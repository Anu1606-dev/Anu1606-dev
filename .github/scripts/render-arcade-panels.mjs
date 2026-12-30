import { mkdir, writeFile } from "node:fs/promises";

const palettes = {
  light: {
    bg: ["#FBF9FE", "#F1EDFA", "#EEF7FA"], panel: "#FFFEFF", border: "#D8D0E5",
    ink: "#302A3D", muted: "#6F687C", purple: "#8063B8", pink: "#D276A5",
    cyan: "#66AEBB", yellow: "#DDBB77", green: "#79A88F", screen: "#F2EFF8",
    skin: "#F5D5C8", hair: "#785D85", hoodie: "#A988C1", white: "#FFFFFF",
  },
  dark: {
    bg: ["#11121A", "#191824", "#20202C"], panel: "#191923", border: "#49465B",
    ink: "#F7F4FB", muted: "#B9B3C4", purple: "#B89AE2", pink: "#E29AC0",
    cyan: "#8CCBD2", yellow: "#E6C783", green: "#9DCDB2", screen: "#242431",
    skin: "#F5D5C8", hair: "#C5A7D0", hoodie: "#9275AA", white: "#FFFFFF",
  },
};

function star(x, y, size, color) {
  return `<path d="M${x} ${y - size}l${size * .24} ${size * .7} ${size * .76} ${size * .3} -${size * .76} ${size * .3} -${size * .24} ${size * .7} -${size * .24} -${size * .7} -${size * .76} -${size * .3} ${size * .76} -${size * .3}Z" fill="${color}"/>`;
}

function heart(x, y, size, color) {
  const unit = size / 7;
  const blocks = [[1,0],[2,0],[4,0],[5,0],[0,1],[1,1],[2,1],[3,1],[4,1],[5,1],[6,1],[0,2],[1,2],[2,2],[3,2],[4,2],[5,2],[6,2],[1,3],[2,3],[3,3],[4,3],[5,3],[2,4],[3,4],[4,4],[3,5]];
  return `<g>${blocks.map(([col,row]) => `<rect x="${x + col * unit}" y="${y + row * unit}" width="${unit + .5}" height="${unit + .5}" fill="${color}"/>`).join("")}</g>`;
}

function headerSvg(mode) {
  const p = palettes[mode];
  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="280" viewBox="0 0 1200 280" role="img" aria-labelledby="title desc">
  <title id="title">Anushka Sarkar · developer profile</title>
  <desc id="desc">A softly colored developer workspace with code monitors and Anushka's full-stack, applied AI, and cloud engineering focus. Theme: ${mode}.</desc>
  <defs>
    <linearGradient id="bg-${mode}" x1="0" y1="0" x2="1" y2="1"><stop stop-color="${p.bg[0]}"/><stop offset=".55" stop-color="${p.bg[1]}"/><stop offset="1" stop-color="${p.bg[2]}"/></linearGradient>
    <linearGradient id="glow-${mode}" x1="0" y1="0" x2="1" y2="0"><stop stop-color="${p.cyan}"/><stop offset=".52" stop-color="${p.purple}"/><stop offset="1" stop-color="${p.pink}"/></linearGradient>
  </defs>
  <rect x="5" y="5" width="1190" height="270" rx="28" fill="url(#bg-${mode})" stroke="${p.border}" stroke-width="1.5"/>
  <path d="M25 52h17v-18h20m1096 8h-24v18h-18M27 228h32v18h23m1087-19h-25v-18h-17" fill="none" stroke="${p.cyan}" stroke-width="1.5" opacity=".55"/>
  <rect x="42" y="34" width="263" height="28" rx="14" fill="${p.panel}" stroke="${p.border}"/>
  <circle cx="59" cy="48" r="5" fill="${p.green}"/><text x="73" y="52" fill="${p.muted}" font-family="Verdana,Arial,sans-serif" font-size="11" font-weight="700" letter-spacing="1.1">FULL-STACK · APPLIED AI</text>
  <text x="43" y="119" fill="${p.ink}" font-family="Verdana,Arial,sans-serif" font-size="43" font-weight="800" letter-spacing="-.8">Hi, I'm Anushka!</text>
  <text x="46" y="153" fill="${p.purple}" font-family="Verdana,Arial,sans-serif" font-size="15" font-weight="700">FULL-STACK DEVELOPMENT · APPLIED AI · CLOUD</text>
  <text x="46" y="181" fill="${p.muted}" font-family="Verdana,Arial,sans-serif" font-size="14">I design and build thoughtful products and AI-powered tools.</text>
  <text x="46" y="202" fill="${p.muted}" font-family="Verdana,Arial,sans-serif" font-size="14">Exploring cloud architecture, observability and RAG evaluation.</text>
  <rect x="44" y="220" width="167" height="27" rx="13.5" fill="${p.panel}" stroke="${p.cyan}"/><text x="60" y="238" fill="${p.ink}" font-family="Verdana,Arial,sans-serif" font-size="11" font-weight="700">DESIGN · BUILD · IMPROVE</text>
  <rect x="222" y="220" width="171" height="27" rx="13.5" fill="${p.panel}" stroke="${p.pink}"/><text x="239" y="238" fill="${p.ink}" font-family="Verdana,Arial,sans-serif" font-size="11" font-weight="700">ENGINEERING WITH CARE</text>
  ${star(685, 60, 8, p.pink)}${star(722, 101, 5, p.yellow)}${star(1124, 82, 7, p.purple)}${star(702, 176, 4, p.cyan)}
  <path d="M674 228h486" stroke="url(#glow-${mode})" stroke-width="2" stroke-linecap="round" opacity=".7"/>
  <rect x="745" y="39" width="179" height="101" rx="9" fill="${p.panel}" stroke="${p.cyan}" stroke-width="2"/>
  <rect x="754" y="48" width="161" height="80" rx="4" fill="${p.screen}"/>
  <path d="M765 64h64m-64 12h112m-112 12h80m-80 12h104m-104 12h52" stroke="${p.purple}" stroke-width="3" stroke-linecap="round" opacity=".85"/>
  <circle cx="899" cy="56" r="3" fill="${p.pink}"/><circle cx="889" cy="56" r="3" fill="${p.yellow}"/>
  <rect x="936" y="57" width="164" height="83" rx="8" fill="${p.panel}" stroke="${p.pink}" stroke-width="2"/>
  <rect x="944" y="65" width="148" height="66" rx="4" fill="${p.screen}"/>
  <path d="M955 81h40m-40 11h91m-91 11h65m-65 11h104" stroke="${p.cyan}" stroke-width="3" stroke-linecap="round" opacity=".85"/>
  <path d="M729 144q0-20 20-23h63q20 3 20 23v44h-103Z" fill="${p.purple}" opacity=".35" stroke="${p.purple}" stroke-width="2"/>
  <path d="M795 151q-7-36 27-43 37 5 29 43l-7 17h-44Z" fill="${p.hair}" stroke="${p.pink}" stroke-width="2"/>
  <ellipse cx="822" cy="150" rx="24" ry="29" fill="${p.skin}" stroke="${p.ink}" stroke-width="1.4"/>
  <path d="M799 146q-2-37 26-39 29 4 23 39l-8-15q-17 8-35-2Z" fill="${p.hair}"/>
  <path d="M801 139q-10-2-9 12 2 9 11 7m41-19q10-2 9 12-2 9-11 7" fill="none" stroke="${p.pink}" stroke-width="5" stroke-linecap="round"/>
  <path d="M815 114q-11-9-18-2 3 12 18 8m3-6q10-9 17-2-3 12-17 8" fill="${p.pink}" stroke="${p.purple}" stroke-width="1.5"/><circle cx="817" cy="116" r="3" fill="${p.yellow}"/>
  <circle cx="814" cy="151" r="2" fill="${p.ink}"/><circle cx="831" cy="151" r="2" fill="${p.ink}"/><path d="M817 163q7 6 13 0" fill="none" stroke="${p.pink}" stroke-width="2" stroke-linecap="round"/>
  <circle cx="806" cy="160" r="3" fill="${p.pink}" opacity=".55"/><circle cx="839" cy="160" r="3" fill="${p.pink}" opacity=".55"/>
  <path d="M786 181q35-24 69 0l11 44h-96Z" fill="${p.hoodie}" stroke="${p.purple}" stroke-width="2"/>
  <path d="M785 196l-22 20m91-20 21 17" stroke="${p.skin}" stroke-width="8" stroke-linecap="round"/>
  <rect x="824" y="190" width="114" height="52" rx="7" fill="${p.panel}" stroke="url(#glow-${mode})" stroke-width="3"/>
  <path d="M838 204h40m-40 10h77m-77 10h51" stroke="${p.cyan}" stroke-width="3" stroke-linecap="round"/>
  <path d="M811 244h143l13 8H798Z" fill="${p.purple}" stroke="${p.border}" stroke-width="1.5"/>
  <path d="M1016 199h53l-5 27q-2 7-9 7h-25q-7 0-9-7Z" fill="${p.panel}" stroke="${p.border}" stroke-width="1.5"/><path d="M1064 204h9q10 0 7 11-2 7-13 6" fill="none" stroke="${p.pink}" stroke-width="3"/><path d="M1028 190q-5-7 1-12m15 12q-5-7 1-12" fill="none" stroke="${p.purple}" stroke-width="2" stroke-linecap="round"/>
  <path d="M1136 225v-47m0 20q-27-32-31-8 20 18 31 8m0 5q26-32 31-8-17 17-31 8" fill="none" stroke="${p.green}" stroke-width="3"/>
</svg>`;
}

function profileSvg(mode) {
  const p = palettes[mode];
  const lines = [
    "B.Tech in Information Technology · GNIT, Kolkata",
    "Full-stack products with React, TypeScript and Node.js",
    "Applied AI and developer tools, including RAG systems",
    "Growing skills in cloud architecture and observability",
  ];
  const detail = lines.map((line, index) => {
    const y = 84 + index * 30;
    const color = [p.cyan, p.pink, p.yellow, p.green][index];
    return `<rect x="29" y="${y - 10}" width="9" height="9" rx="2" fill="${color}"/><text x="51" y="${y}" class="body">${line}</text>`;
  }).join("");
  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="560" height="218" viewBox="0 0 560 218" role="img" aria-labelledby="title desc">
  <title id="title">About Anushka Sarkar</title>
  <desc id="desc">Information Technology student at Guru Nanak Institute of Technology, Kolkata. Full-stack development, applied AI and developer tooling, with a focus on cloud architecture and observability.</desc>
  <style>.title{font:700 17px Verdana,Arial,sans-serif;fill:${p.ink}}.body{font:12px Verdana,Arial,sans-serif;fill:${p.muted}}.tag{font:700 9px Verdana,Arial,sans-serif;fill:${p.ink};letter-spacing:.5px}</style>
  <rect x="4" y="4" width="552" height="210" rx="22" fill="${p.panel}" stroke="${p.border}" stroke-width="1.5"/>
  <path d="M20 20h24v-6h14" fill="none" stroke="${p.cyan}" stroke-width="2"/><path d="M540 190h-22v8h-16" fill="none" stroke="${p.pink}" stroke-width="2"/>
  <rect x="25" y="22" width="12" height="12" rx="4" fill="${p.purple}"/><text x="50" y="34" class="title">ABOUT ME</text>
  <text x="536" y="32" text-anchor="end" class="tag">EDUCATION · CURRENT FOCUS</text>
  ${detail}
  <rect x="27" y="186" width="169" height="18" rx="9" fill="${p.screen}" stroke="${p.cyan}" stroke-width=".8"/><text x="39" y="199" class="tag">FULL-STACK DEVELOPMENT</text>
  <rect x="204" y="186" width="168" height="18" rx="9" fill="${p.screen}" stroke="${p.pink}" stroke-width=".8"/><text x="216" y="199" class="tag">APPLIED AI &amp; DEVELOPER TOOLS</text>
</svg>`;
}

await mkdir("assets", { recursive: true });
for (const mode of Object.keys(palettes)) {
  await writeFile(`assets/arcade-header-${mode}.svg`, headerSvg(mode), "utf8");
  await writeFile(`assets/arcade-profile-${mode}.svg`, profileSvg(mode), "utf8");
}
