import { mkdir, writeFile } from "node:fs/promises";

const palettes = {
  light: {
    sky: ["#FFFDF4", "#FFF1C8", "#FFF9E7"],
    panel: "#FFFCF3",
    border: "#E6D29B",
    ink: "#67451F",
    muted: "#8B7049",
    flower: "#F3C74F",
    flower2: "#FFD96B",
    center: "#895126",
    leaf: "#75954C",
    bee: "#E8AE35",
    wing: "#FFFFFF",
  },
  dark: {
    sky: ["#141B17", "#2B2D1F", "#1B241A"],
    panel: "#1B241A",
    border: "#756331",
    ink: "#FFF0B5",
    muted: "#D3BF82",
    flower: "#E8B83D",
    flower2: "#FFD564",
    center: "#7B4823",
    leaf: "#91AA5C",
    bee: "#F1C34A",
    wing: "#C9D9B6",
  },
};

function flower(cx, cy, size, p, petals = 12) {
  const leaves = [];
  for (let i = 0; i < petals; i += 1) {
    const angle = (360 / petals) * i;
    const fill = i % 3 === 0 ? p.flower2 : p.flower;
    leaves.push(`<ellipse cx="${cx}" cy="${cy - size * 0.73}" rx="${size * 0.21}" ry="${size * 0.48}" transform="rotate(${angle} ${cx} ${cy})" fill="${fill}" stroke="${p.center}" stroke-opacity=".38" stroke-width="1"/>`);
  }
  const seeds = [];
  for (let i = 0; i < 8; i += 1) {
    const angle = (Math.PI * 2 * i) / 8;
    const sx = cx + Math.cos(angle) * size * 0.21;
    const sy = cy + Math.sin(angle) * size * 0.21;
    seeds.push(`<circle cx="${sx.toFixed(1)}" cy="${sy.toFixed(1)}" r="${Math.max(1, size * 0.035).toFixed(1)}" fill="#F4CF70" opacity=".75"/>`);
  }
  return `<g>${leaves.join("")}<circle cx="${cx}" cy="${cy}" r="${size * 0.36}" fill="${p.center}" stroke="#B87829" stroke-width="1.2"/>${seeds.join("")}</g>`;
}

function bee(cx, cy, scale, p) {
  return `<g transform="translate(${cx} ${cy}) scale(${scale})" stroke="#735027" stroke-width="1.3">
    <ellipse cx="-5" cy="-7" rx="6" ry="4" fill="${p.wing}" transform="rotate(-28 -5 -7)"/>
    <ellipse cx="5" cy="-7" rx="6" ry="4" fill="${p.wing}" transform="rotate(28 5 -7)"/>
    <ellipse cx="0" cy="0" rx="12" ry="8" fill="${p.bee}"/>
    <path d="M-4-7v14M3-7v14" stroke="#5F472A" stroke-width="2.5"/>
    <circle cx="12" cy="-1" r="5" fill="${p.bee}"/>
    <path d="M12-7q-2-5 1-6m3 6q2-5 5-5" fill="none" stroke="#735027" stroke-width="1.1"/>
  </g>`;
}

function leaf(x, y, angle, size, p) {
  return `<path d="M${x} ${y}q${size * 0.65} ${-size * 0.7} ${size} ${-size * 0.35}q${-size * 0.1} ${size * 0.8} ${-size} ${size * 0.65}q${size * 0.35} ${-size * 0.2} ${size} ${-size * 0.3}" transform="rotate(${angle} ${x} ${y})" fill="${p.leaf}" stroke="#52703B" stroke-width="1.2"/>`;
}

function headerSvg(mode) {
  const p = palettes[mode];
  const bgId = `garden-${mode}`;
  const smallFlowers = [
    [275, 45, 10], [370, 25, 8], [465, 40, 9], [736, 36, 9], [836, 24, 8], [932, 42, 10],
    [315, 205, 13], [889, 202, 12],
  ].map(([x, y, s]) => flower(x, y, s, p, 10)).join("");
  const topVine = `<path d="M240 27c95 29 164-17 248 1s149 10 226-4 154 26 252 2" fill="none" stroke="${p.leaf}" stroke-width="2.2" opacity=".85"/>`;
  const largeFlowers = [
    flower(75, 158, 42, p), flower(178, 202, 26, p, 10),
    flower(1097, 153, 41, p), flower(1009, 205, 27, p, 10),
  ].join("");
  const foliage = [
    leaf(60, 188, -30, 34, p), leaf(118, 202, 35, 31, p), leaf(147, 178, -20, 27, p),
    leaf(1071, 187, 28, 33, p), leaf(1125, 191, -34, 29, p), leaf(1038, 204, -10, 27, p),
    leaf(275, 36, 40, 16, p), leaf(475, 29, -28, 15, p), leaf(854, 25, 24, 16, p), leaf(927, 38, -24, 17, p),
  ].join("");

  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="240" viewBox="0 0 1200 240" role="img" aria-labelledby="title desc">
  <title id="title">Anushka Sarkar · sunflower code garden</title>
  <desc id="desc">A warm sunflower-themed developer banner in ${mode} mode, with original sunflower and bee illustrations.</desc>
  <defs>
    <linearGradient id="${bgId}" x1="0" y1="0" x2="1" y2="1"><stop stop-color="${p.sky[0]}"/><stop offset=".52" stop-color="${p.sky[1]}"/><stop offset="1" stop-color="${p.sky[2]}"/></linearGradient>
    <pattern id="pollen-${mode}" width="34" height="34" patternUnits="userSpaceOnUse"><circle cx="5" cy="7" r="1.2" fill="${p.flower}" opacity=".28"/><circle cx="25" cy="26" r="1" fill="${p.leaf}" opacity=".25"/></pattern>
  </defs>
  <rect x="5" y="5" width="1190" height="230" rx="28" fill="url(#${bgId})" stroke="${p.border}" stroke-width="2"/>
  <rect x="6" y="6" width="1188" height="228" rx="27" fill="url(#pollen-${mode})"/>
  <circle cx="1050" cy="25" r="42" fill="${p.flower2}" opacity=".75"/>
  <g stroke="${p.flower}" stroke-width="3" stroke-linecap="round" opacity=".78">
    <path d="M1050 0v-9m0 73v10m-42-49h-10m94 0h10m-81-30-7-7m67 67 7 7m0-67 7-7m-67 67-7 7"/>
  </g>
  ${topVine}
  ${foliage}
  ${smallFlowers}
  ${largeFlowers}
  ${bee(292, 111, 1.2, p)}
  ${bee(905, 91, .88, p)}
  <path d="M341 111c28-28 49 29 80 2 23-21 31-6 45 0" fill="none" stroke="${p.center}" stroke-width="1.3" stroke-dasharray="3 5" opacity=".65"/>
  <text x="600" y="80" text-anchor="middle" fill="${p.muted}" font-family="Verdana,Arial,sans-serif" font-size="13" font-weight="700" letter-spacing="3">HELLO, AND WELCOME TO MY CODE GARDEN</text>
  <text x="600" y="133" text-anchor="middle" fill="${p.ink}" font-family="Verdana,Arial,sans-serif" font-size="39" font-weight="700">Hi there, I’m Anushka! ✦</text>
  <text x="600" y="165" text-anchor="middle" fill="${p.ink}" font-family="Verdana,Arial,sans-serif" font-size="17" font-weight="600">FULL-STACK DEVELOPER · APPLIED AI · CLOUD ENGINEERING</text>
  <text x="600" y="193" text-anchor="middle" fill="${p.muted}" font-family="Verdana,Arial,sans-serif" font-size="14">Growing dependable software from bright ideas 🌻</text>
</svg>`;
}

function aboutSvg(mode) {
  const p = palettes[mode];
  const details = [
    "B.Tech (IT) · Guru Nanak Institute of Technology, Kolkata",
    "Full-stack software · AI developer tooling · cloud systems",
    "Core stack: React · TypeScript · Node.js · FastAPI",
    "Focus: cloud architecture · observability · RAG evaluation",
  ];
  const bullets = details.map((line, index) => {
    const y = 76 + index * 34;
    return `<circle cx="34" cy="${y - 4}" r="4" fill="${index % 2 ? p.leaf : p.flower}" stroke="${p.center}" stroke-width=".8"/><text x="49" y="${y}" class="body">${line}</text>`;
  }).join("");
  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="560" height="230" viewBox="0 0 560 230" role="img" aria-labelledby="title desc">
  <title id="title">About Anushka Sarkar</title>
  <desc id="desc">B.Tech in Information Technology from Guru Nanak Institute of Technology, Kolkata. Full-stack developer focused on practical products, AI developer tools, cloud architecture, observability, and RAG evaluation.</desc>
  <style>
    .title{font:700 18px Verdana,Arial,sans-serif;fill:${p.ink}}
    .body{font:12.5px Verdana,Arial,sans-serif;fill:${p.muted}}
  </style>
  <rect x="4" y="4" width="552" height="222" rx="23" fill="${p.panel}" stroke="${p.border}" stroke-width="2"/>
  <circle cx="31" cy="35" r="13" fill="${p.leaf}"/>
  ${flower(31, 35, 9, p, 10)}
  <text x="55" y="42" class="title">ABOUT ME</text>
  <path d="M486 43c18-23 40-21 55-9" fill="none" stroke="${p.leaf}" stroke-width="1.5"/>
  ${leaf(508, 28, 22, 17, p)}
  ${leaf(530, 37, -25, 14, p)}
  ${bullets}
  ${flower(518, 187, 19, p, 10)}
  <path d="M24 208c60 8 102-7 151 0" fill="none" stroke="${p.leaf}" stroke-width="1.3" opacity=".7"/>
</svg>`;
}

await mkdir("assets", { recursive: true });
for (const mode of Object.keys(palettes)) {
  await writeFile(`assets/sunflower-header-${mode}.svg`, headerSvg(mode), "utf8");
  await writeFile(`assets/sunflower-about-${mode}.svg`, aboutSvg(mode), "utf8");
}
