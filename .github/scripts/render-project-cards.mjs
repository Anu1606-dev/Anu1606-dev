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
    panel: "#FFFCF3",
    border: "#E6D29B",
    ink: "#67451F",
    muted: "#8B7049",
    blue: "#FFF0BE",
    lilac: "#F2E7C8",
    yellow: "#F7D86B",
    pink: "#E4EBCF",
    chipInk: "#5F451F",
  },
  dark: {
    panel: "#1B241A",
    border: "#756331",
    ink: "#FFF0B5",
    muted: "#D3BF82",
    blue: "#4C4526",
    lilac: "#493C2A",
    yellow: "#594617",
    pink: "#38432B",
    chipInk: "#FFECC0",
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

function flower(cx, cy, size, p, count = 10) {
  const petals = [];
  for (let index = 0; index < count; index += 1) {
    const angle = (360 / count) * index;
    petals.push(`<ellipse cx="${cx}" cy="${cy - size * 0.7}" rx="${size * 0.2}" ry="${size * 0.42}" transform="rotate(${angle} ${cx} ${cy})" fill="${index % 3 === 0 ? "#FFE27A" : "#EAB43C"}" stroke="${p.border}" stroke-width=".5"/>`);
  }
  return `<g>${petals.join("")}<circle cx="${cx}" cy="${cy}" r="${size * 0.34}" fill="#805027" stroke="#B47725" stroke-width=".8"/></g>`;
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
  <circle cx="36" cy="37" r="17" fill="#6F9146"/>
  <circle cx="36" cy="37" r="12" fill="none" stroke="#F8E7A2" stroke-opacity=".8"/>
  <text x="36" y="42" text-anchor="middle" fill="#FFFFFF" font-family="Verdana,Arial,sans-serif" font-size="14" font-weight="700">${project.letter}</text>
  <text x="62" y="40" class="eyebrow">FEATURED BUILD</text>
  ${flower(246, 34, 12, p)}
  <text x="22" y="78" class="name">${escapeXml(project.name)}</text>
  <text x="22" y="103" class="body">${escapeXml(project.description[0])}</text>
  <text x="22" y="123" class="body">${escapeXml(project.description[1])}</text>
  ${chips}
  <path d="M22 216h236" stroke="${p.border}" stroke-width="1"/>
  <text x="22" y="229" class="cta">OPEN REPOSITORY</text>
  <path d="M232 224h22m-7-7 7 7-7 7" fill="none" stroke="#719348" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
</svg>`;
}

await mkdir("assets", { recursive: true });
for (const project of projects) {
  for (const mode of Object.keys(palettes)) {
    await writeFile(`assets/project-${project.slug}-${mode}.svg`, cardSvg(project, mode), "utf8");
  }
}
