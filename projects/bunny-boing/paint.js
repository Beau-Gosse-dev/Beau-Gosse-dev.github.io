const pi = Math.PI,
  tau = 2 * pi;
const rainbow = ['#ff458e', '#ff9e2f', '#ffe134', '#45efa3', '#30cfff', '#bc7cff'];
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const art = {};

function circle(c, x, y, r, color) {
  c.fillStyle = color;
  c.beginPath();
  c.arc(x, y, r, 0, tau);
  c.fill();
}
function oval(c, x, y, w, h, angle, color) {
  c.fillStyle = color;
  c.beginPath();
  c.ellipse(x, y, w, h, angle, 0, tau);
  c.fill();
}
function gradient(g, colors) {
  colors.forEach((color, i) => g.addColorStop(i / (colors.length - 1), color));
  return g;
}
function sparkle(c, x, y, size) {
  c.save();
  c.translate(x, y);
  c.scale(size, size);
  c.beginPath();
  c.moveTo(0, -1);
  for (let i = 0; i < 4; i++) {
    c.quadraticCurveTo(0.08, -0.08, 1, 0);
    c.rotate(pi / 2);
  }
  c.fillStyle = 'white';
  c.fill();
  c.restore();
}
function sprite(size, paint) {
  const el = document.createElement('canvas');
  el.width = el.height = size;
  const c = el.getContext('2d');
  c.translate(size / 2, size / 2);
  c.scale(size / 150, size / 150);
  paint(c);
  return el;
}
function jewel(c, kind) {
  const colors = {
    b: ['#0364e0', '#0362c7', '#c7ffff', '#57fffb', '#15daf8', '#0092f9', '#1388ff', '#60f7ff'],
    p: ['#5712c9', '#7220be', '#ffc7ff', '#eb9cff', '#c86aff', '#8f43ef', '#8121e9', '#edb0ff'],
    ball: ['#f493d9', '#db9efe', '#ffffff', '#ffffff', '#fffffd', '#ffe7fd', '#b1bcff', '#ffffff'],
  }[kind];
  circle(c, 0, 0, 50, colors[0]);
  circle(c, 0, -2, 47, gradient(c.createRadialGradient(-13, -20, 2, 0, -2, 48), colors.slice(2)));
  c.lineWidth = 2.4;
  c.strokeStyle = '#fbffffca';
  c.stroke();
  oval(c, -14, -26, 17, 8.7, -0.52, '#fffffff4');
  oval(c, -31, -13, 4, 5, 0.5, 'white');
  oval(c, 23, 23, 10, 3.8, -0.85, '#ffffff7a');
}
function draw(c, img, x, y, width, height = (width * img.height) / img.width) {
  c.drawImage(img, x - width / 2, y - height / 2, width, height);
}

export async function prepare() {
  await Promise.all(
    ['star', 'zap', 'bunny', 'bucket'].map(async (key) => {
      const img = new Image();
      img.src = 'art/' + key + '.webp';
      await img.decode();
      art[key] = img;
    }),
  );
  for (const key of ['b', 'p', 's', 'z', 'ball']) {
    art[key] = sprite(288, (c) => {
      c.shadowColor = '#18057391';
      c.shadowOffsetY = 9;
      c.shadowBlur = 7;
      if (key === 'z' || key === 's') {
        draw(c, art[key === 's' ? 'star' : 'zap'], 0, 0, key === 's' ? 112 : 104);
      } else {
        circle(c, 0, 0, 49, '#483dae');
        c.shadowColor = 'transparent';
        jewel(c, key);
      }
    });
  }
  art.glow = sprite(192, (c) =>
    circle(
      c,
      0,
      0,
      75,
      gradient(c.createRadialGradient(0, 0, 0, 0, 0, 75), ['#fffec4', '#ffe06ba3', '#fff4a83a', '#ffef8a00']),
    ),
  );
}

export class Painter {
  constructor(canvas, game) {
    this.canvas = canvas;
    this.c = canvas.getContext('2d');
    this.g = game;
    this.twinkles = Array.from({ length: 50 }, (_, i) => ({
      x: Math.sin(425 * i + 2) * 0.49,
      y: Math.abs(Math.cos(99 * i)) * 880 + 30,
      r: Math.random() * 6 + 2,
    }));
    this.reset();
  }
  reset() {
    this.dust = [];
    this.catchTime = this.shotTime = -2;
  }
  resize() {
    const { width, height } = this.canvas.getBoundingClientRect();
    const ratio = Math.min(2.5, Math.max(1.55, devicePixelRatio), 2500 / Math.max(1, width));
    this.canvas.width = Math.round(width * ratio);
    this.canvas.height = Math.round(height * ratio);
    this.c.setTransform(this.canvas.height / 1000, 0, 0, this.canvas.height / 1000, this.canvas.width / 2, 0);
    this.c.imageSmoothingQuality = 'high';
    this.g.resize((width / height) * 1000);
  }
  burst(pos, n, kind) {
    const g = this.g;
    if (reduced) n = Math.min(n, 4);
    for (let i = 0; i < n; i++) {
      const a = Math.random() * tau;
      const v = (Math.random() * 250 + 130) * g.scale;
      const party = kind === 'win';
      this.dust.push({
        x: party ? (Math.random() - 0.5) * g.width : pos.x,
        y: party ? -Math.random() * 630 : pos.y,
        vx: Math.cos(a) * v * (party ? 0.33 : 1),
        vy: party ? 160 + Math.random() * 260 : Math.sin(a) * v - 105,
        t: g.time,
        life: party ? 1.6 : 0.36 + Math.random() * 0.35,
        r: (Math.random() * 8 + 5) * g.scale,
        color: rainbow[i % 6],
        party,
        glint: i % 3 === 0,
      });
    }
    if (kind === 's') this.dust.push({ x: pos.x, y: pos.y, star: true, t: g.time, life: 0.64 });
  }
  label(pos, text, life = 0.68) {
    this.dust.push({ x: pos.x, y: pos.y, text, t: this.g.time, life });
  }
  particles(c, g) {
    this.dust = this.dust.filter((p) => g.time - p.t < p.life);
    for (const p of this.dust) {
      const t = g.time - p.t,
        f = t / p.life;
      c.save();
      c.globalAlpha = Math.min(1, (1 - f) * 3);
      if (p.text) {
        const size = Math.round(37 * g.scale);
        c.font = size + 'px Lilita, sans-serif';
        c.textAlign = 'center';
        c.lineWidth = size * 0.18;
        c.lineJoin = 'round';
        c.strokeStyle = '#48138e';
        c.fillStyle = '#fffc82';
        const y = p.y - size * (0.6 + 2 * f),
          w = c.measureText(p.text).width / 2 + 5;
        const x = Math.max(-g.width / 2 + w, Math.min(g.width / 2 - w, p.x));
        c.strokeText(p.text, x, y);
        c.fillText(p.text, x, y);
      } else if (p.star) {
        const targetX = g.width * (g.portrait ? -0.4 : -0.235);
        const x = p.x + (targetX - p.x) * f,
          y = p.y + ((g.portrait ? 207 : 78) - p.y) * f - 135 * Math.sin(pi * f);
        c.translate(x, y);
        c.rotate(f * tau);
        draw(c, art.star, 0, 0, 70 * g.scale * (1 - 0.6 * f));
      } else {
        const r = p.r * (p.party ? 1 : 1 - f * 0.75);
        c.translate(p.x + t * p.vx, p.y + t * p.vy + t * t * (p.party ? 410 : 620));
        c.rotate(t * 7);
        if (p.glint) sparkle(c, 0, 0, r * 1.5);
        else if (p.party) {
          c.fillStyle = p.color;
          c.fillRect(-r, -r * 0.55, r * 2, r * 1.1);
        } else circle(c, 0, 0, r, p.color);
      }
      c.restore();
    }
  }
  launcher(c, g, t) {
    const k = g.portrait ? Math.min(0.94, g.width / 540) : 1;
    const age = g.time - this.shotTime;
    const kick = age < 0.34 ? Math.sin((age * pi) / 0.34) * 9 : 0;
    c.save();
    c.translate(0, g.origin - kick);
    c.scale(k, k);
    // The bunny sits behind the pivot. The muzzle follows the actual firing angle.
    c.save();
    c.rotate(-g.angle * 0.06);
    const h = g.portrait ? 144 : 115;
    draw(c, art.bunny, 0, -h / 2 - 19 + Math.cos(t * 3) * 1.5, (h * art.bunny.width) / art.bunny.height, h);
    c.restore();
    c.save();
    c.rotate(-g.angle);
    const gold = ['#ff9800', '#fffca3', '#ffdb1d', '#ffaf00', '#ff8e00'];
    const pink = ['#c91571', '#ff85c9', '#ff61bc', '#ff3199', '#c31476'];
    const band = (x, y, w, h, r, colors, border) => {
      c.fillStyle = gradient(c.createLinearGradient(x, 0, x + w, 0), colors);
      c.strokeStyle = border;
      c.lineWidth = 2.5;
      c.beginPath();
      c.roundRect(x, y, w, h, r);
      c.fill();
      c.stroke();
    };
    circle(c, 0, 7, 40, '#731370');
    circle(c, 0, 4, 40, gradient(c.createRadialGradient(-14, -22, 3, 0, 6, 40), gold));
    band(-33, -14, 66, 64, 18, pink, '#b81069');
    band(-35, 0, 70, 11, 5, gold, '#ef7c11');
    band(-43, 34 - kick, 86, 32, 14, pink, '#9b176b');
    oval(c, 0, 59 - kick, 42, 13, 0, '#ff84cf');
    oval(c, 0, 58 - kick, 36, 10, 0, '#70105f');
    oval(c, -19, 41 - kick, 12, 3, 0, '#ffe4f2');
    c.restore();
    if (g.phase === 'ready') {
      const x = 54 * Math.sin(g.angle),
        y = 54 * Math.cos(g.angle);
      if (g.power) {
        draw(c, art.glow, x, y, 145);
        for (let i = 0; i < 6; i++) {
          const a = t * 4 + (i * tau) / 6;
          circle(c, x + Math.cos(a) * 26, y + Math.sin(a) * 26, 10, rainbow[i]);
        }
      }
      draw(c, art.ball, x, y + 5, 67);
    }
    c.restore();
  }
  path(c, g, t) {
    const { points, hit } = g.guide();
    const size = g.scale;
    let next = 91 * (g.portrait ? Math.min(0.94, g.width / 540) : 1) + ((t * 46 * size) % (22 * size));
    let i = 0,
      last = { x: 0, y: g.origin, d: 0 };
    for (const p of points) {
      while (p.d >= next) {
        const f = (next - last.d) / (p.d - last.d);
        const x = last.x + (p.x - last.x) * f,
          y = last.y + (p.y - last.y) * f;
        circle(c, x, y, 6 * size, '#1c209b66');
        circle(c, x, y, 4.8 * size, g.power ? rainbow[i++ % 6] : '#fff');
        next += 22 * size;
      }
      last = p;
    }
    if (hit) {
      const r = hit.r * (1.36 + 0.06 * Math.sin(t * 5));
      c.strokeStyle = '#fff9cdde';
      c.lineWidth = 3.4 * size;
      c.beginPath();
      c.arc(hit.x, hit.y, r, 0, tau);
      c.stroke();
    }
  }
  piece(c, g, p, t) {
    if (p.hit) return;
    c.save();
    c.translate(p.x, p.y);
    const cycle = t * 2.1 + p.u * 12 + p.v * 0.01;
    if (p.kind === 's') {
      c.rotate(Math.cos(cycle) * 0.085);
      draw(c, art.glow, 0, 0, p.r * 4.1);
    }
    draw(c, art[p.kind], 0, 0, p.r * 3);
    if ((p.kind === 's' || p.kind === 'z') && Math.sin(cycle) > 0.42) {
      sparkle(c, p.r * 0.75, -p.r * 0.6, (Math.sin(cycle) - 0.42) * p.r * 0.87);
    }
    c.restore();
  }
  ball(c, g, b) {
    // Each color follows the recorded trajectory, including every ricochet.
    const line = b.trail;
    c.lineCap = 'round';
    for (let i = 1; i < line.length; i++) {
      const a = line[i - 1],
        z = line[i],
        f = i / line.length;
      c.strokeStyle = rainbow[Math.min(5, Math.floor((1 - f) * 6))];
      c.globalAlpha = 0.2 + 0.74 * f;
      c.lineWidth = b.r * (0.28 + f * 1.56);
      c.beginPath();
      c.moveTo(a.x, a.y);
      c.lineTo(z.x, z.y);
      c.stroke();
    }
    c.globalAlpha = 1;
    draw(c, art.glow, b.x, b.y, b.r * (b.rainbow ? 7 : 4.3));
    draw(c, art.ball, b.x, b.y, b.r * (b.rainbow ? 3.95 : 3.15));
    if (b.rainbow) sparkle(c, b.x - b.r, b.y - b.r, b.r);
  }
  draw() {
    const c = this.c,
      g = this.g;
    const t = reduced ? 0 : g.time;
    c.clearRect(-g.width / 2 - 2, 0, g.width + 4, 1000);
    for (const s of this.twinkles) {
      c.globalAlpha = 0.38 + 0.32 * Math.sin(t * 1.75 + s.y);
      sparkle(c, s.x * g.width, s.y, s.r * g.scale);
    }
    c.globalAlpha = 1;
    if (g.phase === 'ready') this.path(c, g, t);
    for (const p of g.pegs) this.piece(c, g, p, t);
    const age = g.time - this.catchTime;
    const hop = age < 0.35 ? Math.sin((age * pi) / 0.35) : 0;
    c.save();
    c.translate(g.bucket, 992 - g.bucketWidth * 0.25 - 13 * hop);
    c.scale(1 + 0.09 * hop, 1 - 0.1 * hop);
    draw(c, art.bucket, 0, 0, g.bucketWidth);
    c.restore();
    this.launcher(c, g, t);
    if (g.phase === 'flight') for (const b of g.balls) this.ball(c, g, b);
    this.particles(c, g);
  }
}
