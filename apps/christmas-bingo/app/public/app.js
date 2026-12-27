"use strict";
const $ = s => document.querySelector(s);
const root = $("#root"), dialog = $("#modal");
const isHost = location.pathname.startsWith("/host");
const sizes = {3:8, 4:16, 5:24};
let state = null, filter = "all", query = "", panel = "list", busy = false;
let controller, pollTimer, toastTimer, generation = 0, inviteMode = false;
let pending = null, restoreFocus, draftKey;
const esc = value => String(value).replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const svg = {
  phone:'<rect x="6" y="2" width="12" height="20" rx="2.5"/><path d="M11 18h2"/>',
  help:'<circle cx="12" cy="12" r="9.6"/><path d="M9 9a3 3 0 1 1 4 2.8q-1 .5-1 2.2M12 17.4v.1"/>',
  lock:'<rect x="4" y="10" width="16" height="11" rx="2.5"/><path d="M7 10V7a5 5 0 1 1 10 0v3m-5 4v3"/>',
  edit:'<path d="m4 15 12-12q1-1 2 0l3 3q1 1 0 2L9 20l-6 1zM14 5l5 5"/>',
  check:'<path d="m4 12 5 5L20 6"/>',
  x:'<path d="m6 6 12 12M18 6 6 18"/>',
  copy:'<rect x="8" y="8" width="13" height="13" rx="2"/><path d="M16 8V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v9q0 2 2 2h3"/>',
  arrow:'<path d="M3 12h18m-7-7 7 7-7 7"/>',
  search:'<circle cx="10.5" cy="10.5" r="7.5"/><path d="m16 16 5 5"/>',
  eye:'<path d="M2 12c4-9 16-9 20 0-4 9-16 9-20 0Z"/><circle cx="12" cy="12" r="3"/>',
  undo:'<path d="M3 11h11a5 5 0 0 1 0 10h-3M9 5l-6 6 6 6"/>',
  play:'<path d="M6 4q0-2 2-1l13 8q1.5 1 0 2L8 21q-2 1-2-1Z" stroke="none" fill="currentColor"/>',
  users:'<circle cx="9" cy="8" r="4"/><path d="M2 20a7 6 0 0 1 14 0M16 4a4 4 0 0 1 0 8m2 3q4 1 4 5"/>',
  qr:'<path d="M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zm11 11h2v3h5v4h-3m-4 0v-1m7-6v.5M6.5 6.5h.01m11 0h.01m-11 11h.01"/>',
  chevron:'<path d="m9 5 7 7-7 7"/>',
  more:'<path d="M5 12h.5m6.25 0h.5M19 12h.5" stroke-width="3.8"/>',
  plus:'<path d="M12 4v16M4 12h16"/>',
  redo:'<path d="M4 10a8 8 0 1 1 1 7M4 4v6h6"/>',
  expand:'<path d="M9 4H4v5m11-5h5v5M4 15v5h5m11-5v5h-5"/>',
  gift:'<path d="M3 10v11h18V10M2 7h20v4H2zM12 7v14M12 7Q4 8 5 4q1-5 7 3Zm0 0q8 1 7-3-1-5-7 3Z"/>',
  snow:'<path d="M12 1v22m-3-20 3 3 3-3M9 21l3-3 3 3M2.5 6.5l19 11M2.5 17.5l19-11M3 10l4-1-1-4m12 0-1 4 4 1M3 14l4 1-1 4m12 0-1-4 4-1"/>',
  star:'<path fill="currentColor" stroke-linejoin="round" d="m12 2 3 6.7 7 .8-5.2 5 1.4 7-6.2-3.6-6.2 3.6 1.4-7-5.2-5 7-.8Z"/>'
};
const icon = (name, s=18) => `<svg aria-hidden="true" width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.9">${svg[name]}</svg>`;
const btn = (act, text, cls="", attrs="") => `<button type="button" class="${cls}" data-action="${act}" ${attrs}>${text}</button>`;
const ic = (act, sym, label) => btn(act,icon(sym,21),"square",`aria-label="${label}" title="${label}"`);
const title = '<span>Christmas Bingo</span><img class="holly" src="/holly.svg" alt="">';
const scene = '<img class="village" src="/winter.svg" alt="">';
const players = n => `${n} player${n===1?"":"s"}`;
const plural = (n, word) => `${n} ${word}${n===1?"":"s"}`;
function winners(g) {
  const names = g.winners.map(esc);
  return names.length < 2 ? names.join("") : names.slice(0,-1).join(", ") + " &amp; " + names.at(-1);
}
const ordinal = n => ["", "1st", "2nd", "3rd"][n];
function scoreboard(g, onCard=false) {
  const groups=g.places||[];
  if (onCard ? !groups.length : g.placeLimit!==3) return "";
  const done=g.phase==="finished";
  const progress=done?"Final standings":"Playing for "+ordinal(groups.length+1)+" place";
  const heading=onCard ? (done?"Final standings":"Winners") : progress;
  const next=onCard && !done ? `<small>${progress}</small>` : "";
  const rows=groups.map((names,i)=>`<div class="standing"><b>${ordinal(i+1)}</b><span>${names.map(esc).join(" &amp; ")}</span></div>`).join("");
  return `<section class="standings" aria-label="Round standings"><h3>${icon("star",16)}${heading}${next}</h3>${rows}</section>`;
}
let placementTimer;
const banner = document.createElement("aside");
banner.className="placeBanner";
banner.hidden=true;
banner.setAttribute("aria-label","New bingo");
document.body.appendChild(banner);
function dismissPlacement() {
  clearTimeout(placementTimer);
  banner.hidden=true;
  banner.replaceChildren();
}
function showPlacement(old,g) {
  const groups=g.places||[], previous=old?.places||[];
  if (!old || old.number!==g.number || (!isHost && !g.me) || inviteMode ||
      previous.some((names,i)=>JSON.stringify(names)!==JSON.stringify(groups[i]))) {
    dismissPlacement();
    return;
  }
  if (groups.length<=previous.length) return;
  const announcements=groups.slice(previous.length).map((names,i)=>{
    const place=ordinal(i+previous.length+1)+" place";
    return {place,names:names.join(" & ")};
  });
  $("#say").textContent=announcements.map(a=>a.place+"! "+a.names).join(". ");
  if (!isHost && dialog.open) closeModal();
  if (isHost && g.phase==="finished") window.scrollTo(0,0);
  const rows=announcements.map(a=>`<div class="placeNotice"><b>${a.place}!</b><strong>${esc(a.names)}</strong></div>`).join("");
  banner.innerHTML=`${icon("star",27)}<div>${rows}</div>${ic("dismissPlacement","x","Dismiss announcement")}`;
  banner.hidden=false;
  clearTimeout(placementTimer);
  placementTimer=setTimeout(dismissPlacement,7000);
  celebrate();
}
function toast(text) {
  const box = $("#toast");
  box.textContent = text;
  box.hidden = !text;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(()=>box.hidden=true, 3100);
}
function notice(text) {
  const el = dialog.open ? $("#message") : $("#formError");
  if (el) { el.textContent = text; el.hidden = false; el.scrollIntoView({block:"nearest"}); }
  else toast(text);
}
function modal(heading, content, extra="") {
  if (!dialog.open) restoreFocus = document.activeElement;
  dialog.className = extra;
  dialog.innerHTML = `<div class="dialogHead"><h2 id="dialogTitle">${heading}</h2>${ic("close","x","Close")}</div>
    ${content}<p id="message" class="error" role="alert" hidden></p>`;
  if (!dialog.open) dialog.showModal();
  dialog.scrollTop = 0;
}
function closeModal() {
  if (dialog.open) dialog.close();
}
dialog.addEventListener("close",()=>{
  pending = null;
  inviteMode = false;
  if (restoreFocus?.isConnected) restoreFocus.focus({preventScroll:true});
  dialog.innerHTML="";
});
function confirmAction(heading, text, caption, fn, color="red") {
  pending = fn;
  modal(heading, `<p>${text}</p><div class="actions">${btn("close","Cancel","outline")}${btn("confirm",caption,color)}</div>`);
}
async function request(action, body={}, signal) {
  const r = await fetch("/api/"+action,{method:"POST",cache:"no-store",signal,
    headers:{"Content-Type":"application/json","X-Bingo":"1"},
    body:JSON.stringify({host:isHost,...body})});
  const result = await r.json();
  if (!r.ok) throw Object.assign(new Error(result.error),{status:r.status});
  return result;
}
function cancelPoll() {
  generation++;
  clearTimeout(pollTimer);
  controller?.abort();
}
function online(ok) {
  $("#connection").hidden = ok;
}
function noAccess(message) {
  state=null;
  closeModal();
  root.innerHTML = `<section class="standalone"><div class="ticket">${scene}<div class="inside">
    <h2>${isHost?"Private host view":"Restore your card"}</h2><p>${esc(message)}</p>
    <a class="button green wide" href="/">Go to player view</a></div></div></section>`;
}
async function sync(immediate=false) {
  cancelPoll();
  if (busy) return;
  const gen = generation;
  const c = controller = new AbortController();
  const timeout = setTimeout(()=>c.abort(),26000);
  try {
    const g = await request("state", {since: immediate ? null : state?.rev}, c.signal);
    if (gen !== generation) return;
    online(true);
    if (!g.unchanged && g.rev !== state?.rev) update(g);
    pollTimer=setTimeout(sync,70);
  } catch(e) {
    if (gen !== generation) return;
    if (e.status===403) { noAccess(e.message); return; }
    online(false);
    pollTimer=setTimeout(()=>sync(true),1500);
  } finally {clearTimeout(timeout);}
}
async function change(action, data={}, message="") {
  if (busy) return;
  cancelPoll();
  busy=true;
  const c = new AbortController(), timeout=setTimeout(()=>c.abort(),9000);
  try {
    const before=state?.places?.length||0;
    const result=await request(action,{rev:state?.rev,...data},c.signal);
    online(true);
    closeModal();
    if (["start","reset","save"].includes(action)) { filter="all"; query=""; panel="list"; }
    update(result);
    if (message && result.phase!=="finished" && before===(result.places?.length||0)) toast(message);
    if (["join","start","reset"].includes(action)) window.scrollTo(0,0);
  } catch(e) {
    if (e.status===403) noAccess(e.message);
    else notice(e.status ? e.message : "Lost connection. Check the game before trying again.");
  } finally {
    clearTimeout(timeout);
    busy=false;
    if (state) sync(true);
  }
}
function update(g) {
  const old=state;
  state=g;
  if (isHost) {
    if (old && !inviteMode && (g.number!==old.number || g.phase!==old.phase)) closeModal();
    renderHost();
    if (inviteMode && $("#joined")) $("#joined").textContent=players(g.count)+" joined";
    if (g.phones>old?.phones && dialog.classList.contains("pairHost")) showInvite();
  } else {
    if (!old?.me && !g.me && old && old.phase===g.phase && $("#joinForm")) return;
    if (!g.me || old?.number!==g.number || g.phase!==old?.phase || (dialog.classList.contains("detail") && !g.me.card.includes($(".fullItem")?.textContent))) closeModal();
    renderPlayer(old);
  }
  showPlacement(old,g);
}
function celebrate() {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  for (let i=0;i<52;i++) {
    const a=document.createElement("i");
    a.className="confetti";
    a.style.cssText=`left:${Math.random()*100}vw;background:${["#c33e31","#f9bb51","#489375","#fbf2d6"][i%4]};animation-delay:${Math.random()*.7}s;animation-duration:${1.7+Math.random()*2.2}s`;
    document.body.append(a);
    setTimeout(()=>a.remove(),4800);
  }
}
function header(host) {
  return `<header><div class="bound mast">
    <div class="top"><div class="label">${icon("snow",19)} ${host?"Host view":"Round "+state.number}</div>
    <div class="tools">${host && state.mac ? btn("phone",icon("phone")+"Host on phone","ghost") : ""}${ic("help","help","How to play")}</div></div>
    <h1>${title}</h1>${scene}</div></header>`;
}
function phaseBadge(g) {
  return `<span class="badge ${g.phase}">${{lobby:"Waiting",live:"Live",finished:"Finished"}[g.phase]}</span>`;
}
function renderHost() {
  const g=state, lobby=g.phase==="lobby", done=g.phase==="finished";
  const count=g.items.length, total=sizes[g.size], remaining=count-g.called.length;
  const last=g.called.at(-1);
  const active=document.activeElement;
  const focus=active?.id==="search", pos=active?.selectionStart;
  const scroll=window.scrollY;
  const invite=btn("invite",icon("qr",19)+"Invite","outline mobile");
  const status = done && g.placeLimit!==3?`<div class="winner"><span>${icon("star",21)} Bingo!</span> ${winners(g)}</div>`:
    `<div class="roundLabel"><h2>Round ${g.number}</h2>${phaseBadge(g)}<span class="details">${g.size} × ${g.size} cards <span>·</span> ${players(g.count)}</span></div>`;
  const sidebar=`<aside>
    ${!done ? `<section class="paper invite"><div class="strip"></div>
      <h2>Invite players</h2>
      ${g.url?`<p>Join on the same Wi-Fi.</p>
      <button type="button" class="qr" data-action="invite" aria-label="Show full-screen invitation"><img src="/join-qr.png" alt="Player QR code" /></button>
      <div class="address"><span>${esc(g.url.slice(7,-1))}</span>${ic("copy","copy","Copy player link")}</div>
      ${btn("invite",icon("expand",16)+"Show invitation","link")}`:"<p>Connect the host computer to Wi-Fi and restart Bingo.</p>"}
    </section>`:""}
    <section class="paper roster"><div class="row"><h2>Players <span class="num">${g.count}</span></h2>${icon("users",22)}</div>
    ${g.count ? g.players.map(p=>`<button type="button" class="person" data-action="person" data-id="${p.id}"><span class="initial">${esc(Array.from(p.name)[0].toUpperCase())}</span>
      <span>${esc(p.name)}</span><small>${lobby?"Ready":p.place?ordinal(p.place)+" place":p.away+" away"}</small>${icon("more")}</button>`).join(""):`<p>Names will appear here as people join.</p>`}
    </section>
    ${!lobby&&!done?btn("reset",icon("redo",16)+"New round","link reset"):""}
    </aside>`;
  const control = lobby ? btn("start",icon("play",17)+"Start round","red") :
    done ? btn("reset",icon("redo")+"New round","red") : btn("undo",icon("undo",17)+"Undo last","outline",last===undefined?"disabled":`data-index="${last}"`);
  root.className="host";
  root.innerHTML=header(true)+`<div class="bound content">
    <section class="bar paper ${done?"over":""}">${status}
      <div class="barButtons">${done?btn("undo",icon("undo",17)+"Undo win","outline",`data-index="${last}"`):invite}${control}</div>
    </section>
    ${scoreboard(g)}
    ${done && g.placeLimit===1 && g.winners.length<g.count ? btn("continue",icon("play",17)+"Keep playing for "+(g.count-g.winners.length===1?"2nd":"2nd and 3rd")+" place","green wide keepPlaying"):""}
    <nav class="mobile">${btn("list","Secret list",panel==="list"?"chosen":"")}${btn("people",`Players (${g.count})`,panel==="people"?"chosen":"")}</nav>
    <div class="layout ${panel}">
    <section class="paper sheet">
      <div class="sheetTop"><div class="row"><div class="listHead"><h2>Secret list</h2>${icon("lock",19)}</div>
      ${lobby ? btn("edit",icon(count?"edit":"plus",16)+(count?"Edit list":"Add items"),"outline small") : `<span class="tally">${g.called.length} of ${count} revealed</span>`}</div>
      ${lobby?`<p>${count ? plural(count,"item")+" · ":""}${count<total?`Add ${total-count} ${count?"more ":""}${count===total-1?"item":"items"} for a ${g.size} × ${g.size} card.`:"Only you can see these until you reveal them."}</p>`:""}
      ${count?`<label class="search">${icon("search",20)}<input type="search" id="search" placeholder="Find a phrase or action" aria-label="Search secret list" value="${esc(query)}" autocomplete="off" /></label>`:""}
      ${lobby?"":`<div class="filters">${[["all","All",count],["hidden","Hidden",remaining],["revealed","Revealed",g.called.length]].map(([k,label,num])=>btn("filter",`${label} ${num}`,filter===k?"chosen":"",`data-id="${k}"`)).join("")}</div>`}
      </div>
      <div id="entries"></div>
    </section>${sidebar}</div></div>`;
  renderEntries();
  if(focus) {$("#search")?.focus({preventScroll:true}); $("#search")?.setSelectionRange(pos,pos);}
  if (scroll>0) window.scrollTo(0,scroll);
}
function renderEntries() {
  const g=state, lobby=g.phase==="lobby", done=g.phase==="finished";
  if (!g.items.length) {
    $("#entries").innerHTML=`<div class="empty">${icon("gift",50)}<h3>What happens at Christmas?</h3><p>Add your family’s sayings and traditions, one per line. Each player gets a different mix.</p>${btn("edit","Set up your list","green")}</div>`;
    return;
  }
  let ids=filter==="revealed"?[...g.called].reverse():g.items.map((_,i)=>i);
  $("#entries").innerHTML=ids.filter(i=>(filter!=="hidden"||!g.called.includes(i)) &&
    g.items[i].toLocaleLowerCase().includes(query.trim().toLocaleLowerCase())).map(i=>{
    const opened=g.called.includes(i);
    let action="";
    if (!lobby && (!done||i===g.called.at(-1))) {
      action=btn(opened?"undo":"call",opened?icon("undo",15)+"Undo":icon("eye",17)+"Reveal",
        opened?"small faint":"small mint",`data-index="${i}" aria-label="${opened?"Undo":"Reveal"} ${esc(g.items[i])}"`);
    }
    return `<div class="entry ${opened?"opened":""}"><span class="index">${opened?icon("check",16):String(i+1).padStart(2,"0")}</span><span>${esc(g.items[i])}</span>${action}</div>`;
  }).join("")||`<p class="noMatch">${query?"No matches. Try another word.":filter==="revealed"?"Nothing revealed yet.":"No hidden items left."}</p>`;
}
function editor() {
  const g=state;
  draftKey=JSON.stringify([g.size,g.items]);
  modal("Edit secret list",`<p>One phrase or action per line. Players see each item only when you reveal it on their card.</p>
    <fieldset><legend>Card size</legend><div class="sizes">${[3,4,5].map(n=>`<label><input type="radio" name="size" value="${n}" ${g.size===n?"checked":""}/><span>${n} × ${n}<small>${sizes[n]}+ items</small></span></label>`).join("")}</div></fieldset>
    <div class="row"><label class="strong" for="items">Phrases &amp; actions</label><span class="tally" id="itemCount"></span></div>
    <textarea id="items" spellcheck="true" placeholder="Someone asks for tape&#10;“Is there more pie?”&#10;Someone falls asleep on the sofa">${esc(g.items.join("\n"))}</textarea>
    <p class="hint" id="min"></p>
    <div class="actions">${btn("close","Cancel","outline")}${btn("save","Save list","green")}</div>`,"editor");
  countDraft();
}
const draft=()=>({items:$("#items").value.split(/\r?\n/).map(x=>x.trim()).filter(Boolean),
  size:Number($("input[name=size]:checked").value)});
function countDraft() {
  const {items,size}=draft(), left=sizes[size]-items.length;
  $("#itemCount").textContent=plural(items.length,"item");
  $("#min").textContent=left>0?`Add ${left} more to start, or save and finish later.`:
    `Each card gets ${sizes[size]} items${size===4?".":" and a free center."}`;
}
function showInvite() {
  dismissPlacement();
  const g=state;
  if (!g.url) return notice("Connect your computer to the home network, then restart Bingo.");
  inviteMode=true;
  modal("Christmas Bingo",`<div class="inviteBody"><h3>Scan to join</h3><p>Connect to the same Wi-Fi as the host.</p>
    <img src="/join-qr.png" alt="Scan this QR code to join" />
    <div class="address"><span>${esc(g.url)}</span>${ic("copy","copy","Copy player link")}</div>
    <p id="joined">${players(g.count)} joined</p></div>`,"inviteFull");
}
async function pairing(id) {
  const phone=id==="host";
  modal(phone?"Host on your phone":"Restore card","<p>Preparing a private code…</p>",phone?"pairHost":"restore");
  try {
    const result=await request("invite",{id});
    if (!dialog.open || !dialog.classList.contains(phone?"pairHost":"restore")) return;
    const name=state.players.find(p=>p.id===id)?.name;
    modal(phone?"Host on your phone":"Restore card",`
      <p>${phone?"Scan privately on your own phone. This gives full access to your secret list and controls.":`Only ${esc(name)} should scan this. Their card will move to this browser, signing out the old one.`}</p>
      <img class="privateQR" src="${result.image}" alt="Private one-use code" />
      <p class="center">Use once within 5 minutes on the same Wi-Fi.</p>
      ${phone&&state.phones?`<div class="revoke">${plural(state.phones,"device")} paired ${btn("revoke","Sign out all","link")}</div>`:""}`,phone?"pairHost":"restore");
  } catch(e) {notice(e.message);}
}
function person(id) {
  const p=state.players.find(x=>x.id===id);
  if (!p) return;
  modal(esc(p.name),`<p>${state.phase==="lobby"?"Ready for the next deal.":p.hits+(p.hits===1?" match":" matches")+" on this card."}</p>
    ${btn("restore","Restore on another device","green wide",`data-id="${id}"`)}
    ${state.phase!=="finished" && !p.place?btn("remove","Remove player","link danger wide",`data-id="${id}"`):""}`);
}
function renderPlayer(old) {
  const g=state, me=g.me, lobby=g.phase==="lobby", done=g.phase==="finished";
  root.className="player";
  if (!me) {
    root.innerHTML=`<section class="standalone"><div class="ticket">
      <div class="intro"><div class="label">${icon("snow",20)} Round ${g.number} ${icon("snow",20)}</div>
        <h1>Christmas<br>Bingo<img class="holly" src="/holly.svg" alt=""></h1>${scene}</div>
      <div class="inside">${done?`<h2>Bingo!</h2>${g.placeLimit===3?scoreboard(g):`<p>${winners(g)} won this round.</p>`}<p>Stay here to join the next one.</p>`:
      `<form id="joinForm">
        <label for="name">Your name</label>
        <input id="name" name="name" maxlength="28" autocomplete="nickname" required placeholder="Enter your name" />
        <p class="error" role="alert" hidden id="formError"></p>
        <button class="red wide">Join game ${icon("arrow",20)}</button>
      </form><p class="hint">Come back in this browser to keep your card.</p>`}
      </div></div>${btn("help",icon("help",18)+"How to play","ghost")}</section>`;
    return;
  }
  const n=g.size, previous=old?.me, first=me.opened.at(-1);
  const newMatches=me.opened.filter(i=>!previous?.opened.includes(i));
  const grid=me.card.map((value,i)=>{
    const win=me.lines.some(line=>line.includes(i));
    const where=`Row ${Math.floor(i/n)+1}, column ${(i%n)+1}`;
    const classes="tile"+(win?" winning":"");
    if (value===null) return `<div class="${classes} free" aria-label="Free center">${icon("star",28)}<b>FREE</b></div>`;
    if (value===false) return `<div class="${classes} hidden" aria-label="${where}, hidden">${icon("gift",28)}</div>`;
    return btn("tile",`<span>${esc(value)}</span>`,classes+" open"+(old&&newMatches.includes(i)?" flip":""),`data-index="${i}" aria-label="${where}, ${esc(value)}"`);
  }).join("");
  let card = "";
  if (lobby) {
    card=`<div class="waiting"><div class="gift">${icon("gift",46)}</div><h2>You’re in, ${esc(me.name)}!</h2>
      <p>Your card will appear here when the host starts the round.</p>
      <div class="pulse"><i></i> ${players(g.count)} joined</div></div>`;
  } else {
    card=`<div class="nameRow"><h2>${esc(me.name)}’s card</h2>${phaseBadge(g)}</div>
    <div class="board n${n}" style="--n:${n}">
      ${n===5?'<div class="letters" aria-hidden="true"><span>B</span><span>I</span><span>N</span><span>G</span><span>O</span></div>':""}
      <div class="grid">${grid}</div>
    </div>
    ${done && !me.place?"":`<div class="progress"><div>${icon("check",16)} ${me.opened.length} of ${sizes[n]} revealed</div><b>${me.place?"Bingo! "+ordinal(me.place)+" place":me.away===1?"One away!":me.away+" away"}</b></div>`}
    ${first!==undefined?`<div class="latest"><div class="label">${icon("gift",17)} Latest on your card</div><p>${esc(me.card[first])}</p></div><p class="footnote">Tap any revealed square to read it.</p>`:
    `<p class="auto">Your squares open automatically as the host reveals them.</p>`}
    ${scoreboard(g,true)}`;
  }
  root.innerHTML=header(false)+`<div class="bound content"><div class="paper playerCard">${card}</div>
      ${btn("help",icon("help",17)+"How to play","link how")}</div>`;
  if (old && newMatches.length && old.places?.length===g.places?.length) $("#say").textContent="Revealed: "+me.card[first];
}
function help() {
  const n=state?.size||5;
  modal("How to play",`<section class="rules"><h3>Join on your phone</h3><p>Scan the player code on the host’s Wi-Fi and enter your name. Return to the same link in the same browser to pick up your card.</p>
    <h3>Watch the squares open</h3><p>When a secret phrase is said or an action happens, the host reveals it. Only cards with that item light up. You don’t have to mark anything.</p>
    <h3>Get ${n} in a line</h3><p>Complete a row, column or diagonal to win.${n%2?" The center is free.":""} Bingo is automatic. Players who get bingo on the same reveal share a place. Only your first bingo counts.${state?.placeLimit===3?" Play continues until third place or until everyone has bingo.":" The host can continue for second and third place."}</p>
    ${isHost?`<h3>While hosting</h3><p>Show the invitation to players. Keep the host code private. You can undo a reveal, restore a lost card from Players or start a new round with the same list.</p>`:""}</section>
    ${btn("close","Got it","green wide")}`);
}
function copied() {
  if (!inviteMode) {toast("Player link copied");return;}
  $("#joined").textContent="Player link copied";
  setTimeout(()=>{if($("#joined")) $("#joined").textContent=players(state.count)+" joined";},2200);
}
async function copyLink() {
  const url=state.url;
  try {
    if (navigator.clipboard) {await navigator.clipboard.writeText(url);copied();return;}
  } catch {}
  const tmp=document.createElement("input");
  tmp.value=url; tmp.readOnly=true; tmp.className="sr";
  (dialog.open?dialog:document.body).append(tmp);
  tmp.select(); tmp.setSelectionRange(0,url.length);
  let ok=false;
  try {ok=document.execCommand("copy");} catch {}
  tmp.remove();
  if (ok) copied();
  else window.prompt("Copy the player link",url);
}
function reset() {
  modal("New round?",`<p>This ends the current round and clears all marks. You can edit the list before dealing fresh cards.</p>
    <label class="check"><input type="checkbox" id="keep" checked> Keep all ${players(state.count)} signed in</label>
    <div class="actions">${btn("close","Cancel","outline")}${btn("new","New round","red")}</div>`);
}
document.addEventListener("click",ev=>{
  const b=ev.target.closest("button[data-action]");
  if (!b || b.disabled || busy) return;
  const {action,id,index}=b.dataset;
  const i=Number(index);
  switch(action){
    case "dismissPlacement": dismissPlacement();break;
    case "close": closeModal();break;
    case "help":help();break;
    case "list":case "people": panel=action; renderHost();break;
    case "phone":pairing("host");break;
    case "restore":pairing(id);break;
    case "revoke":confirmAction("Sign out hosts?","All paired phones will lose access. You can pair them again from this computer.","Sign out",()=>change("revoke"));break;
    case "person": person(id);break;
    case "remove":confirmAction("Remove player?","This player will lose their card. They can join again while the round is open.","Remove",()=>change("remove",{id}));break;
    case "confirm":pending?.();break;
    case "edit":editor();break;
    case "save":
      if (draftKey!==JSON.stringify([state.size,state.items])) return notice("The list changed on another device. Copy your edits before reopening the list.");
      change("save",draft(),"List saved");break;
    case "continue":change("continue",{},"Round resumed");break;
    case "start":
      if (state.items.length<sizes[state.size]) {editor(); notice("Add more items or choose a smaller card to begin.");break;}
      if (!state.count) {showInvite();break;}
      change("start");break;
    case "filter":filter=id;renderHost();break;
    case "invite":showInvite();break;
    case "copy":copyLink();break;
    case "call":change("call",{index:i},"Revealed on matching cards");break;
    case "undo":change("undo",{index:i},"Reveal undone");break;
    case "reset":reset();break;
    case "new":change("reset",{clear:!$("#keep").checked});break;
    case "tile":modal("Revealed square",`<p class="fullItem">${esc(state.me.card[i])}</p>${btn("close","Back to card","green wide")}`,"detail");break;
  }
});
document.addEventListener("input",ev=>{
  if (ev.target.id==="items"||ev.target.name==="size") {
    countDraft(); $("#message").hidden=true;
  }
  if (ev.target.id==="name") $("#formError").hidden=true;
  if (ev.target.id==="search") { query=ev.target.value; renderEntries(); }
});
document.addEventListener("submit",ev=>{
  ev.preventDefault();
  if (ev.target.id==="joinForm") change("join",{name:$("#name").value});
});
document.addEventListener("visibilitychange",()=>{if (!document.hidden && state) sync(true);});
addEventListener("pageshow",e=>{if (e.persisted) sync(true);});
addEventListener("online",()=>sync(true));
addEventListener("offline",()=>online(false));
async function init() {
  document.title=isHost?"Host · Christmas Bingo":"Christmas Bingo";
  const code=new URLSearchParams(location.hash.slice(1)).get("pair");
  if (code) {
    history.replaceState(null,"",location.pathname);
    try { update(await request("redeem",{code})); }
    catch(e) { noAccess(e.status?e.message:"Reconnect to the host’s Wi-Fi and scan again.");return; }
  }
  sync(true);
}
init();
