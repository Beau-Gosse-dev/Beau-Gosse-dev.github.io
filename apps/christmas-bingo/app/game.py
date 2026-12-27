"""Private game engine. Only the per-player projection leaves the host."""
import copy
import base64
import hashlib
import json
import os
import secrets
import threading
import time
import unicodedata
from pathlib import Path

import segno

SIZES = {3: 8, 4: 16, 5: 24}
RNG = secrets.SystemRandom()


class Problem(Exception):
    def __init__(self, message, status=400):
        self.status = status
        super().__init__(message)


def required(condition, message="Please check that entry.", status=400):
    if not condition:
        raise Problem(message, status)


def cleaned(raw):
    required(isinstance(raw, str))
    s = unicodedata.normalize("NFC", " ".join(raw.split()))
    required(not any(unicodedata.category(c) in ("Cc", "Cs") for c in s))
    return s


def check_items(items):
    required(isinstance(items, list) and len(items) <= 400, "Use up to 400 entries.")
    result = []
    seen = set()
    for raw in items:
        s = cleaned(raw)
        if s:
            required(len(s) <= 240, "Keep each item under 241 characters.")
            required(s.casefold() not in seen, "Repeated item: " + s)
            result.append(s)
            seen.add(s.casefold())
    return result


def token_id(value):
    return hashlib.sha256(value.encode()).hexdigest() if value else ""


def lines(n):
    for i in range(n):
        yield list(range(n*i, n*i+n))
        yield list(range(i, n*n, n))
    yield list(range(0, n*n, n+1))
    yield [i*n+n-1-i for i in range(n)]


def score(card, called, size):
    if not card:
        return size, []
    opened = set(called) | {None}
    missing = [(sum(card[i] not in opened for i in line), line) for line in lines(size)]
    return min(x for x, _ in missing), [line for x, line in missing if not x]


def deal(game):
    n = game["size"]
    used = {tuple(p["card"]) for p in game["players"]}
    for _ in range(2000):
        card = RNG.sample(range(len(game["items"])), SIZES[n])
        if n % 2:
            card.insert(n*n//2, None)
        if tuple(card) not in used and score(card, game["called"], n)[0] > 0:
            return card
    raise Problem("It's too late to deal another card this round. Try again next round.")


def qr(url):
    return segno.make_qr(url, error="m").png_data_uri(scale=9, border=4)


def fresh(items, size):
    return dict(items=items, size=size, number=1, phase="lobby", players=[], called=[],
                phones=[], rev=secrets.token_hex(12))


def find_player(g, pid):
    return next((p for p in g["players"] if p["id"] == pid), None)


def standings(g):
    """Rank first bingos by reveal order. Replaying it also handles undo and restarts."""
    order = {item: turn for turn, item in enumerate(g["called"], 1)}
    order[None] = 0
    by_turn = {}
    for player in g["players"]:
        card = player["card"]
        if not card:
            continue
        turn = min((max(order[card[i]] for i in line)
                    for line in lines(g["size"])
                    if all(card[i] in order for i in line)), default=None)
        if turn is not None:
            by_turn.setdefault(turn, []).append(player["name"])
    return [by_turn[turn] for turn in sorted(by_turn)]


def check_finish(g):
    places = standings(g)
    complete = (len(places) >= g.get("place_limit", 1) or
                (places and sum(map(len, places)) == len(g["players"])))
    g["phase"] = "finished" if complete else "live"


def view(g, host, player_token):
    n = g["size"]
    called = g["called"]
    places = standings(g)
    ranks = {name: rank for rank, names in enumerate(places, 1) for name in names}
    result = dict(number=g["number"], phase=g["phase"], size=n, count=len(g["players"]),
                  rev=g["rev"], winners=places[0] if places else [], me=None,
                  places=places, placeLimit=g.get("place_limit", 1))
    if host:
        result.update(items=g["items"], called=called, players=[], phones=len(g["phones"]))
    for p in g["players"]:
        away, winning = score(p["card"], called, n)
        place = ranks.get(p["name"])
        hits = [k for k in called if k in p["card"]]
        if host:
            result["players"].append(dict(id=p["id"], name=p["name"], away=away, hits=len(hits), place=place))
        elif p["token"] == player_token:
            # A face-down square is always just false. No secret IDs, list, or shuffle seed.
            card = [None if k is None else g["items"][k] if k in called else False
                    for k in p["card"]]
            result["me"] = dict(name=p["name"], card=card, away=away, lines=winning, place=place,
                                opened=[p["card"].index(k) for k in hits])
    return result


class Game:
    def __init__(self, filename, base_url, items=None, size=5):
        self.filename = Path(filename)
        self.cv = threading.Condition()
        self.invites = {}
        self.base = base_url
        self.invite_qr = base64.b64decode(qr(base_url).split(',')[1]) if base_url else None
        if self.filename.is_file():
            self.state = json.loads(self.filename.read_text(encoding="utf-8"))
        else:
            self.save(fresh(check_items(items or []), size))

    def save(self, g):
        path = self.filename.with_suffix(".tmp")
        with path.open("w", encoding="utf-8") as f:
            json.dump(g, f, ensure_ascii=False)
            f.flush()
            os.fsync(f.fileno())
        os.replace(path, self.filename)
        self.state = g

    def request(self, action, data, mac, cookies):
        required(isinstance(data, dict))
        host = data.get("host") is True
        phone = token_id(cookies.get("host"))
        pid = token_id(cookies.get("player"))
        cookie = None
        with self.cv:
            g = self.state
            if action == "redeem":
                code = data.get("code")
                claim = self.invites.get(token_id(code)) if isinstance(code, str) else None
                required(claim and claim[1] > time.monotonic(),
                         "This code was used or expired. Ask for a fresh code.", 410)
                target = claim[0]
                host = target == "host"
                new = copy.deepcopy(g)
                key = secrets.token_urlsafe(32)
                if host:
                    new["phones"].append(token_id(key))
                    cookie = ("host", key)
                else:
                    player = find_player(new, target)
                    required(player, "That card is no longer in the game.", 410)
                    pid = player["token"] = token_id(key)
                    cookie = ("player", key)
                new["rev"] = secrets.token_hex(12)
                self.save(new)
                del self.invites[token_id(code)]
                self.cv.notify_all()
                g = new
            else:
                if action == "state" and data.get("since") == g["rev"]:
                    if host:
                        required(mac or phone in g["phones"], "Pair this device from the host computer.", 403)
                    self.cv.wait_for(lambda: self.state["rev"] != data["since"], timeout=18)
                    g = self.state
                required(not host or mac or phone in g["phones"], "Pair this device from the host computer.", 403)
                if action == "state":
                    if data.get("since") == g["rev"]:
                        return {"unchanged": True}, None
                elif action == "invite" and host:
                    target = data.get("id")
                    required(self.base, "Connect your computer to the home network and relaunch Bingo.")
                    required((target == "host" and mac) or find_player(g, target), "Unavailable.", 403)
                    code = secrets.token_urlsafe(24)
                    expires = time.monotonic() + 300
                    self.invites = {k: v for k, v in self.invites.items()
                                    if v[1] > time.monotonic() and v[0] != target}
                    self.invites[token_id(code)] = (target, expires)
                    url = self.base + ("host" if target == "host" else "") + "#pair=" + code
                    return {"image": qr(url), "url": url}, None
                else:
                    new = copy.deepcopy(g)
                    if action == "join" and not host:
                        if any(p["token"] == pid for p in g["players"]):
                            return view(g, False, pid), None
                        required(g["phase"] != "finished", "This round is over. Wait for the next one.")
                        name = cleaned(data.get("name"))
                        required(0 < len(name) <= 28, "Enter a name up to 28 characters.")
                        required(not any(p["name"].casefold() == name.casefold() for p in g["players"]),
                                 "That name is taken. Add an initial, or ask the host to restore your card.")
                        required(len(g["players"]) < 120, "This game is full.")
                        card = deal(g) if g["phase"] == "live" else []
                        key = secrets.token_urlsafe(32)
                        pid = token_id(key)
                        new["players"].append(dict(name=name, id=secrets.token_hex(8), token=pid, card=card))
                        cookie = ("player", key)
                    elif host:
                        required(data.get("rev") == g["rev"],
                                 "The game just changed. Check it and try again.", 409)
                        self.control(new, action, data, mac)
                    else:
                        raise Problem("Only the host can do that.", 403)
                    new["rev"] = secrets.token_hex(12)
                    self.save(new)
                    g = new
                    self.cv.notify_all()

            result = view(g, host, pid)
            if host:
                result.update(mac=mac, url=self.base)
            return result, cookie

    def control(self, g, action, data, mac):
        phase = g["phase"]
        if action == "save":
            required(phase == "lobby", "Start a new round to edit your list.")
            size = data.get("size")
            required(type(size) is int and size in SIZES)
            g["items"] = check_items(data.get("items"))
            g["size"] = size
        elif action == "start":
            required(phase == "lobby", "Already started.")
            required(len(g["items"]) >= SIZES[g["size"]], "Add more items before starting.")
            required(g["players"], "Have at least one player join first.")
            for player in g["players"]:
                player["card"] = deal(g)
            g["phase"] = "live"
        elif action == "call":
            k = data.get("index")
            required(phase == "live", "This round isn't live.")
            required(type(k) is int and 0 <= k < len(g["items"]))
            required(k not in g["called"], "Already revealed.")
            g["called"].append(k)
            check_finish(g)
        elif action == "continue":
            required(phase == "finished" and g.get("place_limit", 1) == 1,
                     "This round is already playing for places.")
            required(sum(map(len, standings(g))) < len(g["players"]), "Everyone already has bingo.")
            g["place_limit"] = 3
            check_finish(g)
        elif action == "undo":
            k = data.get("index")
            required(type(k) is int and k in g["called"], "This item hasn't been revealed.")
            required(phase != "finished" or g["called"][-1] == k, "Undo the winning reveal first.")
            g["called"].remove(k)
            check_finish(g)
        elif action == "remove":
            required(phase != "finished", "Start a new round first.")
            p = find_player(g, data.get("id"))
            required(p, "This player has already left.")
            if phase == "live":
                required(not score(p["card"], g["called"], g["size"])[1],
                         "A player who has placed stays on the scoreboard.")
            g["players"].remove(p)
            if phase == "live":
                check_finish(g)
        elif action == "reset":
            g.pop("place_limit", None)
            g.update(number=g["number"]+1, phase="lobby", called=[])
            if data.get("clear") is True:
                g["players"] = []
            for p in g["players"]:
                p["card"] = []
        elif action == "revoke":
            required(mac, "Only available on the host computer.", 403)
            g["phones"] = []
            self.invites = {k: v for k, v in self.invites.items() if v[0] != "host"}
        else:
            raise Problem("Unknown action.", 404)
