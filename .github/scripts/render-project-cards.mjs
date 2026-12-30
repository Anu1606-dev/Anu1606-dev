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
    panel: "#F7FBFF",
    border: "#A7D9F7",
    ink: "#07569B",
    muted: "#356E9D",
    blue: "#DDF2FF",
    lilac: "#E9DFFF",
    yellow: "#FFF4C2",
    pink: "#FFE7EE",
    chipInk: "#174C78",
  },
  dark: {
    panel: "#0A182B",
    border: "#24547A",
    ink: "#F3FAFF",
    muted: "#A9DFFF",
    blue: "#123957",
    lilac: "#30294E",
    yellow: "#3D361A",
    pink: "#43283A",
    chipInk: "#EAF7FF",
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
  <circle cx="36" cy="37" r="17" fill="#168DE2"/>
  <circle cx="36" cy="37" r="12" fill="none" stroke="#DDF2FF" stroke-opacity=".75"/>
  <text x="36" y="42" text-anchor="middle" fill="#FFFFFF" font-family="Verdana,Arial,sans-serif" font-size="14" font-weight="700">${project.letter}</text>
  <text x="62" y="40" class="eyebrow">FEATURED BUILD</text>
  <path d="m244 24 3 7 7 .5-5.5 4.6 1.8 7-6.3-3.8-6.3 3.8 1.8-7-5.5-4.6 7-.5 3-7Z" fill="#FFE58A" stroke="#D9A900" stroke-width=".7"/>
  <text x="22" y="78" class="name">${escapeXml(project.name)}</text>
  <text x="22" y="103" class="body">${escapeXml(project.description[0])}</text>
  <text x="22" y="123" class="body">${escapeXml(project.description[1])}</text>
  ${chips}
  <path d="M22 216h236" stroke="${p.border}" stroke-width="1"/>
  <text x="22" y="229" class="cta">OPEN REPOSITORY</text>
  <path d="M232 224h22m-7-7 7 7-7 7" fill="none" stroke="#168DE2" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
</svg>`;
}

const skillGroups = [
  { title: "Frontend", tags: ["React", "TypeScript", "Vite", "Tailwind CSS", "Redux"] },
  { title: "Backend", tags: ["Node.js", "Express", "FastAPI", "Socket.io", "REST APIs"] },
  { title: "Data & cloud", tags: ["MongoDB", "Firebase", "PostgreSQL", "AWS", "Docker"] },
  { title: "AI + DevOps", tags: ["Gemini", "RAG", "FastEmbed", "Prometheus", "Grafana"] },
];

function skillsSvg(mode) {
  const p = palettes[mode];
  const chipFills = [p.blue, p.lilac, p.yellow, p.pink, p.blue];
  const cards = skillGroups
    .map((group, index) => {
      const x = 20 + index * 276;
      const chips = group.tags
        .map((tag, tagIndex) => {
          const col = tagIndex % 2;
          const row = Math.floor(tagIndex / 2);
          const chipX = x + 15 + col * 120;
          const chipY = 124 + row * 31;
          return `<rect x="${chipX}" y="${chipY}" width="108" height="23" rx="11.5" fill="${chipFills[tagIndex]}"/><text x="${chipX + 54}" y="${chipY + 15.5}" text-anchor="middle" class="chip">${escapeXml(tag)}</text>`;
        })
        .join("");
      const colors = ["#168DE2", "#A78BFA", "#F2C94C", "#F49CB8"];
      return `<g>
        <rect x="${x}" y="68" width="264" height="196" rx="21" fill="${p.panel}" stroke="${p.border}" stroke-width="1.5"/>
        <circle cx="${x + 29}" cy="96" r="13" fill="${colors[index]}"/>
        <text x="${x + 29}" y="100.5" text-anchor="middle" fill="#fff" font-family="Verdana,Arial,sans-serif" font-size="11" font-weight="700">${index + 1}</text>
        <text x="${x + 50}" y="101" class="group">${escapeXml(group.title)}</text>
        ${chips}
      </g>`;
    })
    .join("");

  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="1120" height="320" viewBox="0 0 1120 320" role="img" aria-labelledby="title desc">
  <title id="title">Anushka’s top gadgets and skills</title>
  <desc id="desc">Frontend: React, TypeScript, Vite, Tailwind CSS, Redux. Backend: Node.js, Express, FastAPI, Socket.io, REST APIs. Data and cloud: MongoDB, Firebase, PostgreSQL, AWS, Docker. AI and DevOps: Gemini, RAG, FastEmbed, Prometheus, Grafana.</desc>
  <style>
    .title{font:700 18px Verdana,Arial,sans-serif;fill:${p.ink}}
    .tagline{font:italic 13px Verdana,Arial,sans-serif;fill:${p.muted}}
    .group{font:700 15px Verdana,Arial,sans-serif;fill:${p.ink}}
    .chip{font:700 11px Verdana,Arial,sans-serif;fill:${p.chipInk}}
    .learn{font:12px Verdana,Arial,sans-serif;fill:${p.muted}}
  </style>
  <rect x="4" y="4" width="1112" height="312" rx="25" fill="${p.panel}" stroke="${p.border}" stroke-width="2"/>
  <circle cx="32" cy="35" r="13" fill="#168DE2"/>
  <path d="m32 24 3 7 7 .5-5.5 4.5 1.8 7-6.3-3.8-6.3 3.8 1.8-7-5.5-4.5 7-.5 3-7Z" fill="#FFE58A"/>
  <text x="56" y="41" class="title">TOP GADGETS &amp; SKILLS</text>
  <text x="1090" y="40" text-anchor="end" class="tagline">tools today · big dreams tomorrow ✦</text>
  ${cards}
  <path d="M20 279h1080" stroke="${p.border}" stroke-width="1"/>
  <text x="28" y="301" class="learn">Currently learning: cloud architecture · backend systems · RAG evaluation · AI application engineering</text>
</svg>`;
}

await mkdir("assets", { recursive: true });
for (const project of projects) {
  for (const mode of Object.keys(palettes)) {
    await writeFile(`assets/project-${project.slug}-${mode}.svg`, cardSvg(project, mode), "utf8");
  }
}
for (const mode of Object.keys(palettes)) {
  await writeFile(`assets/skills-panel-${mode}.svg`, skillsSvg(mode), "utf8");
}
