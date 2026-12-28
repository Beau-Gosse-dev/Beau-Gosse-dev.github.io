import { layout } from './boards.js';

export const step = 1 / 180;
const gravity = 880;
const clamp = (n, a, b) => Math.min(b, Math.max(n, a));
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const radius = { s: 34, b: 24, p: 24, z: 29 };
const value = { s: 100, b: 10, p: 25, z: 50 };

// Positions use a 1000-unit tall viewport with the launcher at x = 0.
export class Game {
  constructor(onEvent) {
    this.emit = onEvent;
  }
  start(level, width) {
    this.level = level;
    this.pegs = layout(level).map((p) => ({ u: p.x / 1200 - 0.5, v: p.y, kind: p.kind, hit: false }));
    this.total = this.pegs.filter((p) => p.kind === 's').length;
    this.balls = [];
    this.time = this.shots = this.stars = this.score = this.misses = this.combo = 0;
    this.power = false;
    this.phase = 'ready';
    this.angle = 0;
    this.resize(width);
  }
  resize(width) {
    this.width = width;
    const old = this.span;
    this.portrait = width < 980;
    this.scale = clamp(width / 835, 0.36, 1.04);
    this.span = this.portrait
      ? width * 0.95
      : Math.min(1390, width * 0.72 + Math.max(0, 1500 - width) * 0.29);
    this.edge = Math.min(width * 0.5, this.span * 0.5 + 62 * this.scale);
    this.speed = 760 + 0.18 * this.span;
    this.r = 18 * this.scale;
    this.origin = this.portrait ? 179 : 139;
    this.bucketWidth = clamp(222 * this.scale, 128, 235);
    this.floor = 992 - this.bucketWidth * 0.41;
    if (old)
      for (const b of this.balls) {
        b.x *= this.span / old;
        b.r = this.r;
        b.trail.length = 0;
      }
    for (const p of this.pegs) {
      p.r = radius[p.kind] * this.scale;
      p.x = p.u * this.span;
      p.y = this.portrait ? 305 + (p.v - 240) * 0.93 : p.v;
      if (!this.portrait && Math.abs(p.x) < 95) p.y = Math.max(p.y, 286 - Math.abs(p.x) * 0.2);
    }
    // Make room for the largest pieces on narrow screens while keeping the pattern.
    for (let n = 0; n < 10; n++) {
      for (let i = 1; i < this.pegs.length; i++) {
        const a = this.pegs[i];
        for (let j = 0; j < i; j++) {
          const b = this.pegs[j],
            d = dist(a, b);
          const pad = (a.r + b.r + 10 * this.scale - d) / 2;
          if (pad > 0) {
            const dx = ((a.x - b.x) * pad) / d,
              dy = ((a.y - b.y) * pad) / d;
            a.x = clamp(a.x + dx, -this.edge + a.r, this.edge - a.r);
            b.x = clamp(b.x - dx, -this.edge + b.r, this.edge - b.r);
            a.y += dy;
            b.y -= dy;
          }
        }
      }
    }
    this.moveBucket();
  }
  moveBucket() {
    const reach = Math.min(this.edge - this.bucketWidth * 0.51, this.width * 0.337 - this.bucketWidth * 0.45);
    this.bucket = reach * Math.sin(this.time * 1.12);
  }
  nearestStar(x, y) {
    let best,
      min = Infinity;
    for (const p of this.pegs) {
      if (p.hit || p.kind !== 's') continue;
      const d = Math.hypot(p.x - x, p.y - y);
      if (d < min) {
        best = p;
        min = d;
      }
    }
    return best;
  }
  aim(x, y) {
    if (this.phase !== 'ready') return;
    let target = this.nearestStar(x, y);
    // Soft snap on small fingers. A rainbow shot always steers toward a star.
    if (this.power || dist({ x, y }, target) < target.r * 1.62) {
      x = target.x;
      y = target.y;
    } else {
      const item = this.pegs.find((p) => !p.hit && dist({ x, y }, p) < p.r * 1.05);
      if (item) {
        x = item.x;
        y = item.y;
      }
    }
    // Solve the low ballistic arc to the tapped location, accounting for gravity.
    const dy = Math.max(65, y - this.origin),
      v2 = this.speed ** 2;
    const rad = Math.sqrt(Math.max(0, v2 ** 2 + gravity * (2 * dy * v2 - gravity * x * x)));
    const t = Math.sqrt((2 * (x * x + dy * dy)) / (v2 + gravity * dy + rad));
    this.turn(Math.atan2(x, dy - 0.5 * gravity * t * t));
  }
  turn(angle) {
    this.angle = clamp(angle, -1.78, 1.78);
  }
  launch() {
    return {
      x: 0,
      y: this.origin,
      vx: this.speed * Math.sin(this.angle),
      vy: this.speed * Math.cos(this.angle),
      r: this.r,
      age: 0,
      trail: [],
      rainbow: this.power,
    };
  }
  shoot() {
    if (this.phase !== 'ready') return;
    // Re-snap a power shot after keyboard aiming, an orientation change or a repeat tap.
    if (this.power) {
      let best,
        delta = Infinity;
      const angle = this.angle;
      for (const p of this.pegs) {
        if (p.hit || p.kind !== 's') continue;
        this.aim(p.x, p.y);
        const d = Math.abs(angle - this.angle);
        if (d < delta) {
          delta = d;
          best = this.angle;
        }
      }
      this.turn(best);
    }
    const ball = this.launch();
    this.balls.push(ball);
    this.phase = 'flight';
    this.power = false;
    this.combo = 0;
    this.shots++;
    this.startStars = this.stars;
    this.elapsed = 0;
    this.emit('shoot', ball);
  }
  move(b) {
    b.age += step;
    b.vy += gravity * step;
    b.x += b.vx * step;
    b.y += b.vy * step;
    if (Math.abs(b.x) + b.r > this.edge) {
      b.x = Math.sign(b.x) * (this.edge - b.r);
      b.vx *= -0.93;
    }
    if (b.y < this.origin + 5 && b.vy < 0 && b.age > 0.18) b.vy *= -0.85;
  }
  touching(b, p) {
    const r = p.r + b.r;
    return !p.hit && (b.x - p.x) ** 2 + (b.y - p.y) ** 2 < r * r;
  }
  guide() {
    const b = this.launch(),
      points = [];
    let d = 0;
    for (let i = 0; i < 195; i++) {
      this.move(b);
      d += Math.hypot(b.vx, b.vy) * step;
      if (i % 2 === 0) points.push({ x: b.x, y: b.y, d });
      if (b.y > this.floor) break;
      const hit = this.pegs.find((p) => this.touching(b, p) && (!b.rainbow || p.kind === 's'));
      if (hit) return { points, hit };
    }
    return { points };
  }
  bounce(b, p) {
    const d = dist(b, p) || 1;
    const nx = (b.x - p.x) / d,
      ny = (b.y - p.y) / d;
    const dot = b.vx * nx + b.vy * ny;
    if (dot >= 0) return;
    b.vx = (b.vx - 2 * dot * nx) * 0.83;
    b.vy = (b.vy - 2 * dot * ny) * 0.81;
    // A direct hit still kicks sideways to keep the ball dancing.
    if (Math.abs(b.vx) < 85) b.vx = (p.x > 0 ? -1 : 1) * 220;
    b.vy = Math.max(-485, b.vy);
  }
  pop(b, p) {
    p.hit = true;
    this.combo++;
    const points = value[p.kind] * Math.min(5, Math.ceil(this.combo / 3));
    this.score += points;
    if (p.kind === 's') this.stars++;
    this.emit('pop', { p, points, combo: this.combo });
    if (p.kind === 'z') {
      for (const dir of [-1, 1]) {
        this.balls.push({ ...b, x: p.x, y: p.y, vx: dir * 525, vy: -285, age: 0, rainbow: false, trail: [] });
      }
      this.emit('split', p);
    }
    if (this.stars === this.total) {
      this.phase = 'cheer';
      this.delay = 1.45;
      this.emit('cheer', p);
    }
  }
  update() {
    this.time += step;
    this.moveBucket();
    if (this.phase === 'ready' || this.phase === 'won') return;
    if (this.phase === 'cheer') {
      this.delay -= step;
      if (this.delay <= 0) {
        this.phase = 'won';
        this.emit('won');
      }
      return;
    }
    this.elapsed += step;
    for (let i = this.balls.length - 1; i >= 0; i--) {
      const b = this.balls[i];
      this.move(b);
      if (Math.floor(b.age / step) % 2 === 0) {
        b.trail.push({ x: b.x, y: b.y });
        if (b.trail.length > 21) b.trail.shift();
      }
      for (const p of this.pegs) {
        if (!this.touching(b, p)) continue;
        if (!b.rainbow) this.bounce(b, p);
        this.pop(b, p);
        if (this.phase === 'cheer') return;
        if (!b.rainbow) break;
      }
      if (
        b.y >= this.floor &&
        b.y <= this.floor + 13 &&
        Math.abs(b.x - this.bucket) < this.bucketWidth * 0.28 + b.r * 0.55
      ) {
        this.score += 200;
        this.power = true;
        this.emit('catch', { x: this.bucket, y: this.floor });
        this.balls.splice(i, 1);
      } else if (b.y > 1030 || this.elapsed > 14) {
        this.balls.splice(i, 1);
      }
    }
    if (!this.balls.length) {
      this.misses = this.stars === this.startStars ? this.misses + 1 : 0;
      if (this.misses >= 2) this.power = true;
      this.phase = 'ready';
      const target = this.nearestStar(0, this.origin);
      this.aim(target.x, target.y);
      this.emit('ready');
    }
  }
}
