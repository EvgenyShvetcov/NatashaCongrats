import React, { useEffect, useRef, useState, useCallback } from "react";
import { createRoot } from "react-dom/client";
import htm from "htm";
import confetti from "canvas-confetti";

const html = htm.bind(React.createElement);

// Морды для стикеров: размер исходного фото, центр морды и её диаметр в пикселях фото
const HEADS = [
  { id: "dog", src: "photos/dog.jpg", w: 600, h: 800, cx: 360, cy: 195, d: 390, say: "Гав-гав! 🐶", ring: "#ffb347" },
  { id: "cat", src: "photos/cat.jpg", w: 450, h: 800, cx: 215, cy: 180, d: 340, say: "Мяу! 🐱", ring: "#ff6fae" },
  { id: "catbox", src: "photos/cat-box.jpg", w: 1280, h: 960, cx: 575, cy: 335, d: 330, say: "Мррр 💕", ring: "#7fd1ff" },
  { id: "catkiss", src: "photos/kiss.jpg", w: 960, h: 1280, cx: 235, cy: 560, d: 480, say: "Мяу? 🎂", ring: "#b48cff" },
];

const CONGRATS = [
  "Поздравляю! 🎉",
  "С днюхой! 🎂",
  "Денег мешок! 💸",
  "Любви море! ❤️",
  "Ура Наташе! 🥳",
  "Будь счастлива! ✨",
];

const FALLING = ["💸", "❤️", "🐾", "✨", "💰", "🌸"];
const MAX_PETS = 22;
const rand = (a, b) => a + Math.random() * (b - a);
const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];

function faceStyle(head, size) {
  const k = size / head.d;
  return {
    backgroundImage: `url(${head.src})`,
    backgroundSize: `${head.w * k}px ${head.h * k}px`,
    backgroundPosition: `${-(head.cx * k - size / 2)}px ${-(head.cy * k - size / 2)}px`,
    borderColor: head.ring,
  };
}

// Летающие морды: отскакивают от краёв экрана и крутятся, по клику говорят и сыпят сердечками
function FlyingPets({ apiRef }) {
  const items = useRef([]);
  const nodes = useRef({});
  const [list, setList] = useState([]);
  const [bubbles, setBubbles] = useState([]);

  const say = useCallback((x, y, text) => {
    const id = Math.random();
    setBubbles((b) => [...b, { id, x, y, text }]);
    setTimeout(() => setBubbles((b) => b.filter((it) => it.id !== id)), 1600);
  }, []);

  const add = useCallback((head, opts = {}) => {
    const small = window.innerWidth < 600;
    const size = opts.size ?? rand(small ? 70 : 100, small ? 105 : 150);
    const a = opts.angle ?? rand(0, Math.PI * 2);
    const speed = opts.speed ?? rand(0.8, 1.8);
    const p = {
      key: head.id + "-" + Math.random().toString(36).slice(2, 8),
      head,
      size,
      x: opts.x != null ? opts.x - size / 2 : rand(0, window.innerWidth - size),
      y: opts.y != null ? opts.y - size / 2 : rand(0, window.innerHeight - size),
      vx: Math.cos(a) * speed,
      vy: Math.sin(a) * speed,
      r: rand(-20, 20),
      vr: rand(-0.8, 0.8),
      fresh: !!opts.fresh,
    };
    items.current = [...items.current, p].slice(-MAX_PETS);
    setList(items.current.map(({ key, head, size, fresh }) => ({ key, head, size, fresh })));
    return p;
  }, []);

  useEffect(() => {
    HEADS.forEach((h) => add(h));
  }, [add]);

  useEffect(() => {
    apiRef.current = { add, say };
  }, [apiRef, add, say]);

  useEffect(() => {
    let raf;
    const tick = () => {
      const W = window.innerWidth;
      const H = window.innerHeight;
      for (const p of items.current) {
        // Свежая морда сначала тормозит после «выстрела» из кнопки
        const speed = Math.hypot(p.vx, p.vy);
        if (speed > 2.2) { p.vx *= 0.985; p.vy *= 0.985; }
        p.x += p.vx;
        p.y += p.vy;
        p.r += p.vr;
        if (p.x < 0) { p.x = 0; p.vx = Math.abs(p.vx); }
        if (p.x > W - p.size) { p.x = W - p.size; p.vx = -Math.abs(p.vx); }
        if (p.y < 0) { p.y = 0; p.vy = Math.abs(p.vy); }
        if (p.y > H - p.size) { p.y = H - p.size; p.vy = -Math.abs(p.vy); }
        const el = nodes.current[p.key];
        if (el) el.style.transform = `translate3d(${p.x}px, ${p.y}px, 0) rotate(${p.r}deg)`;
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);

  const poke = (key, head, e) => {
    const p = items.current.find((it) => it.key === key);
    if (p) {
      p.vx = -p.vx * 3;
      p.vy = -p.vy * 3;
      p.vr = rand(-12, 12);
      setTimeout(() => (p.vr = rand(-0.8, 0.8)), 900);
    }
    say(e.clientX, e.clientY, head.say);
    confetti({
      particleCount: 22,
      spread: 80,
      startVelocity: 22,
      scalar: 1.6,
      shapes: [confetti.shapeFromText({ text: "❤️", scalar: 2 })],
      origin: { x: e.clientX / window.innerWidth, y: e.clientY / window.innerHeight },
    });
  };

  return html`
    <div className="pets">
      ${list.map(
        (p) => html`<div
          key=${p.key}
          ref=${(el) => (nodes.current[p.key] = el)}
          className="pet"
          style=${{ width: p.size + "px", height: p.size + "px" }}
          onClick=${(e) => poke(p.key, p.head, e)}
        >
          <div className=${"face" + (p.fresh ? " fresh" : "")} style=${faceStyle(p.head, p.size)}></div>
        </div>`
      )}
      ${bubbles.map(
        (b) => html`<div key=${b.id} className="bubble" style=${{ left: b.x + "px", top: b.y + "px" }}>${b.text}</div>`
      )}
    </div>
  `;
}

// Медленный дождь из эмодзи
function EmojiRain() {
  const [drops] = useState(() =>
    Array.from({ length: 22 }, (_, i) => ({
      id: i,
      e: FALLING[i % FALLING.length],
      left: rand(0, 100),
      delay: rand(-24, 0),
      dur: rand(12, 24),
      size: rand(16, 32),
    }))
  );
  return html`<div className="rain">
    ${drops.map(
      (d) => html`<span
        key=${d.id}
        style=${{ left: d.left + "%", animationDelay: d.delay + "s", animationDuration: d.dur + "s", fontSize: d.size + "px" }}
        >${d.e}</span
      >`
    )}
  </div>`;
}

const PALETTE = ["#ff5fa2", "#ffb347", "#8fd3ff", "#b48cff", "#ffffff", "#ffe066"];

function sideCannons() {
  const end = Date.now() + 1400;
  (function frame() {
    confetti({ particleCount: 5, angle: 60, spread: 65, origin: { x: 0, y: 0.75 }, colors: PALETTE });
    confetti({ particleCount: 5, angle: 120, spread: 65, origin: { x: 1, y: 0.75 }, colors: PALETTE });
    if (Date.now() < end) requestAnimationFrame(frame);
  })();
}

function App() {
  const pets = useRef(null);
  const [count, setCount] = useState(0);

  useEffect(() => {
    const t = setTimeout(sideCannons, 600);
    return () => clearTimeout(t);
  }, []);

  const congrats = useCallback((e) => {
    const r = e.currentTarget.getBoundingClientRect();
    const x = r.left + r.width / 2;
    const y = r.top;
    const head = pick(HEADS);
    const size = window.innerWidth < 600 ? 120 : 170;
    pets.current?.add(head, { x, y: y - size / 2, size, angle: rand(-Math.PI * 0.8, -Math.PI * 0.2), speed: rand(7, 10), fresh: true });
    pets.current?.say(x, y - size, pick(CONGRATS));
    confetti({
      particleCount: 90,
      spread: 100,
      startVelocity: 38,
      colors: PALETTE,
      origin: { x: x / window.innerWidth, y: y / window.innerHeight },
    });
    setCount((c) => c + 1);
  }, []);

  return html`
    <div className="aurora" aria-hidden="true">
      <i className="b1"></i><i className="b2"></i><i className="b3"></i><i className="b4"></i>
    </div>
    <${EmojiRain} />
    <${FlyingPets} apiRef=${pets} />

    <main className="card">
      <div className="badge">🎂 Сегодня праздник</div>
      <h1>
        <span className="line1">С днём рождения,</span>
        <span className="name">Наташа!</span>
      </h1>

      <figure className="hero">
        <div className="hero-glow"></div>
        <div className="polaroid main">
          <img src="photos/natasha.jpg" alt="Наташа" />
          <figcaption>Королева вечера ✨</figcaption>
        </div>
        <span className="sticker s1">💖</span>
        <span className="sticker s2">🎉</span>
        <span className="sticker s3">🌟</span>
      </figure>

      <p className="lead">Желаем тебе</p>
      <ul className="wishes">
        <li><b>💸</b>Много денег</li>
        <li><b>❤️</b>Море любви</li>
        <li><b>🐱</b>Кошечек</li>
        <li><b>🐶</b>И собачек</li>
      </ul>
      <p className="text">
        Пусть каждый день будет тёплым, как кот на плече, и радостным, как собака, которая ждёт у двери.
        А всё остальное приложится!
      </p>

      <div className="cta">
        <button className="btn" onClick=${congrats}>
          <span>Поздравляю!</span> 🎉
        </button>
        <p className="hint">
          ${count === 0 ? "Жми и смотри, кто выпрыгнет 🐾" : `Поздравили уже ${count} раз 🥳 Ещё!`}
        </p>
      </div>

      <div className="gallery">
        <div className="polaroid tilt-l"><img src="photos/kiss.jpg" alt="Наташа с котом" /><figcaption>Любовь 💕</figcaption></div>
        <div className="polaroid tilt-r"><img src="photos/cat-box.jpg" alt="Кот в коробке" /><figcaption>Начальник коробки</figcaption></div>
        <div className="polaroid tilt-l2"><img src="photos/dog.jpg" alt="Собака" /><figcaption>Главный улыбака</figcaption></div>
      </div>

      <p className="footer">Тыкай в летающие морды, они говорят 🐾</p>
    </main>
  `;
}

createRoot(document.getElementById("root")).render(html`<${App} />`);
