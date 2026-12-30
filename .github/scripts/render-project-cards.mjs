import { mkdir, writeFile } from "node:fs/promises";

const projects = [
  {
    slug: "nexora",
    letter: "N",
    name: "Nexora",
    description: ["Cloud + AI incident", "intelligence & investigation"],
    tags: ["React", "FastAPI", "Gemini", "Grafana"],
  },
  {
    slug: "codeatlas",
    letter: "C",
    name: "CodeAtlas",
    description: ["RAG codebase assistant", "with grounded source links"],
    tags: ["React", "TypeScript", "MongoDB", "BullMQ"],
  },
  {
    slug: "devtinder",
    letter: "D",
    name: "DevTinder",
    description: ["Developer networking", "with real-time chat"],
    tags: ["React", "Redux", "Socket.io", "AWS SES"],
  },
  {
    slug: "snapspend",
    letter: "S",
    name: "SnapSpend",
    description: ["AI receipt expense tracker", "with spending insights"],
    tags: ["React", "Firebase", "Gemini", "Recharts"],
  },
];

const palettes = {
  light: {
    panel: "#FFF9FD",
    border: "#DABAE7",
    ink: "#39234F",
    muted: "#766082",
    blue: "#E4F8FD",
    lilac: "#F0E1FF",
    yellow: "#FFF0CF",
    pink: "#FFE0F3",
    chipInk: "#512D69",
    purple: "#9865DE",
    cyan: "#5AC6D3",
    rose: "#E94FAE",
  },
  dark: {
    panel: "#1B1429",
    border: "#815991",
    ink: "#FFF2FF",
    muted: "#D7C6E3",
    blue: "#18313B",
    lilac: "#392044",
    yellow: "#47331F",
    pink: "#48203F",
    chipInk: "#F4DFF2",
    purple: "#BD7CFA",
    cyan: "#75DDE4",
    rose: "#FF76D2",
  },
};

function escapeXml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&apos;");
}

function pixelHeart(x, y, size, color) {
  const blocks = [[1,0],[2,0],[4,0],[5,0],[0,1],[1,1],[2,1],[3,1],[4,1],[5,1],[6,1],[0,2],[1,2],[2,2],[3,2],[4,2],[5,2],[6,2],[1,3],[2,3],[3,3],[4,3],[5,3],[2,4],[3,4],[4,4],[3,5]];
  return `<g>${blocks.map(([col,row]) => `<rect x="${x + col * size}" y="${y + row * size}" width="${size + .4}" height="${size + .4}" fill="${color}"/>`).join("")}</g>`;
}

function cardSvg(project, mode) {
  const p = palettes[mode];
  const chipFills = [p.blue, p.lilac, p.yellow, p.pink];
  const tagPositions = [
    [22, 164],
    [146, 164],
    [22, 191],
    [146, 191],
  ];
  const chips = project.tags
    .map((label, index) => {
      const [x, y] = tagPositions[index];
      const width = 112;
      return `<rect x="${x}" y="${y}" width="${width}" height="21" rx="10.5" fill="${chipFills[index]}"/><text x="${x + width / 2}" y="${y + 14.5}" text-anchor="middle" class="chip">${escapeXml(label)}</text>`;
    })
    .join("");

  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="280" height="240" viewBox="0 0 280 240" role="img" aria-labelledby="title desc">
  <title id="title">${escapeXml(project.name)} · Anushka’s featured build</title>
  <desc id="desc">${escapeXml(project.description.join(" "))}. Built with ${escapeXml(project.tags.join(", "))}. Click to open the repository.</desc>
  <style>
    .eyebrow{font:700 10px Verdana,Arial,sans-serif;letter-spacing:1.4px;fill:${p.muted}}
    .name{font:700 21px Verdana,Arial,sans-serif;fill:${p.ink}}
    .body{font:13px Verdana,Arial,sans-serif;fill:${p.muted}}
    .chip{font:700 11px Verdana,Arial,sans-serif;fill:${p.chipInk}}
    .cta{font:700 10px Verdana,Arial,sans-serif;letter-spacing:1px;fill:${p.ink}}
  </style>
  <rect x="4" y="4" width="272" height="232" rx="24" fill="${p.panel}" stroke="${p.border}" stroke-width="2"/>
  <circle cx="36" cy="37" r="17" fill="${p.purple}"/>
  <circle cx="36" cy="37" r="12" fill="none" stroke="${p.rose}" stroke-opacity=".95" stroke-width="1.5"/>
  <text x="36" y="42" text-anchor="middle" fill="#FFFFFF" font-family="Verdana,Arial,sans-serif" font-size="14" font-weight="700">${project.letter}</text>
  <text x="62" y="40" class="eyebrow">QUEST BUILD</text>
  ${pixelHeart(232, 24, 3, p.rose)}
  <text x="22" y="78" class="name">${escapeXml(project.name)}</text>
  <text x="22" y="103" class="body">${escapeXml(project.description[0])}</text>
  <text x="22" y="123" class="body">${escapeXml(project.description[1])}</text>
  ${chips}
  <path d="M22 216h236" stroke="${p.border}" stroke-width="1"/>
  <text x="22" y="229" class="cta">OPEN REPOSITORY</text>
  <path d="M232 224h22m-7-7 7 7-7 7" fill="none" stroke="${p.rose}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
</svg>`;
}

await mkdir("assets", { recursive: true });
for (const project of projects) {
  for (const mode of Object.keys(palettes)) {
    await writeFile(`assets/project-${project.slug}-${mode}.svg`, cardSvg(project, mode), "utf8");
  }
}
