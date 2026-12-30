const username = process.env.GITHUB_USER;
const token = process.env.GITHUB_TOKEN;

if (!username || !token) {
  throw new Error("GITHUB_USER and GITHUB_TOKEN are required.");
}

const query = `
  query ($login: String!) {
    user(login: $login) {
      contributionsCollection {
        totalCommitContributions
        totalPullRequestContributions
        contributionCalendar {
          totalContributions
          weeks {
            contributionDays {
              date
              contributionCount
              contributionLevel
            }
          }
        }
      }
      repositories(first: 100, ownerAffiliations: OWNER, privacy: PUBLIC) {
        totalCount
        nodes {
          isFork
          stargazerCount
          languages(first: 10, orderBy: { field: SIZE, direction: DESC }) {
            edges {
              size
              node { name }
            }
          }
        }
      }
    }
  }
`;

const response = await fetch("https://api.github.com/graphql", {
  method: "POST",
  headers: {
    Authorization: `bearer ${token}`,
    "Content-Type": "application/json",
    "User-Agent": "anushka-sunflower-profile-widgets",
  },
  body: JSON.stringify({ query, variables: { login: username } }),
});

if (!response.ok) {
  throw new Error(`GitHub GraphQL returned HTTP ${response.status}.`);
}

const payload = await response.json();
if (payload.errors?.length) {
  throw new Error(payload.errors.map((error) => error.message).join("; "));
}

const user = payload.data?.user;
const contributions = user?.contributionsCollection;
const calendar = contributions?.contributionCalendar;
if (!calendar?.weeks?.length) {
  throw new Error(`No contribution calendar was returned for ${username}.`);
}

const repositories = (user.repositories?.nodes ?? []).filter((repo) => !repo.isFork);
const totalStars = repositories.reduce((sum, repo) => sum + (repo.stargazerCount ?? 0), 0);
const languageSizes = new Map();
for (const repo of repositories) {
  for (const edge of repo.languages?.edges ?? []) {
    const name = edge.node?.name;
    if (name) languageSizes.set(name, (languageSizes.get(name) ?? 0) + edge.size);
  }
}
const languageTotal = [...languageSizes.values()].reduce((sum, size) => sum + size, 0);
const topLanguages = [...languageSizes.entries()]
  .map(([name, size]) => ({ name, size, percent: languageTotal ? (size / languageTotal) * 100 : 0 }))
  .sort((a, b) => b.size - a.size)
  .slice(0, 4);

const palettes = {
  light: {
    background: "#FFFDF6",
    panel: "#FFFBEB",
    border: "#E5D19A",
    ink: "#67451F",
    muted: "#8A7048",
    levels: ["#F5F0DB", "#E9DEAC", "#F4D367", "#E6AD32", "#6F984B"],
    segments: ["#F1C64D", "#E49D2B", "#6F984B", "#B8753B"],
    tile: ["#FFF4CE", "#F7E9C4", "#EAF0D7"],
    seed: "#8A5026",
  },
  dark: {
    background: "#111811",
    panel: "#1B241A",
    border: "#756331",
    ink: "#FFF0B5",
    muted: "#D3BF82",
    levels: ["#222A1F", "#615020", "#A87922", "#E4AF35", "#91AD56"],
    segments: ["#F1C64D", "#E49D2B", "#91AD56", "#B8753B"],
    tile: ["#302B1B", "#342A1B", "#25301D"],
    seed: "#7B4823",
  },
};

const levelIndex = {
  NONE: 0,
  FIRST_QUARTILE: 1,
  SECOND_QUARTILE: 2,
  THIRD_QUARTILE: 3,
  FOURTH_QUARTILE: 4,
};

function escapeXml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&apos;");
}

function flower(cx, cy, size, p, count = 12) {
  const petals = [];
  for (let i = 0; i < count; i += 1) {
    const angle = (360 / count) * i;
    const color = i % 3 === 0 ? "#FFDA68" : "#EAAF36";
    petals.push(`<ellipse cx="${cx}" cy="${cy - size * 0.72}" rx="${size * 0.2}" ry="${size * 0.43}" transform="rotate(${angle} ${cx} ${cy})" fill="${color}"/>`);
  }
  return `<g>${petals.join("")}<circle cx="${cx}" cy="${cy}" r="${size * 0.34}" fill="${p.seed}" stroke="#B77731" stroke-width="1"/></g>`;
}

function bee(cx, cy, scale, p) {
  return `<g transform="translate(${cx} ${cy}) scale(${scale})" stroke="${p.seed}" stroke-width="1.2">
    <ellipse cx="-5" cy="-7" rx="6" ry="4" fill="#FFFFFF" opacity=".85" transform="rotate(-28 -5 -7)"/>
    <ellipse cx="5" cy="-7" rx="6" ry="4" fill="#FFFFFF" opacity=".85" transform="rotate(28 5 -7)"/>
    <ellipse cx="0" cy="0" rx="12" ry="8" fill="#F2C34C"/>
    <path d="M-4-7v14M3-7v14" stroke="#6B4B27" stroke-width="2.5"/>
    <circle cx="12" cy="-1" r="5" fill="#F2C34C"/>
    <path d="M12-6q-2-5 1-6m3 6q2-5 5-5" fill="none"/>
  </g>`;
}

function panelStart(width, height, title, mode, desc) {
  const p = palettes[mode];
  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img" aria-labelledby="title desc">
  <title id="title">${escapeXml(title)}</title>
  <desc id="desc">${escapeXml(desc)}</desc>
  <style>
    .heading{font:700 16px Verdana,Arial,sans-serif;fill:${p.ink}}
    .value{font:700 25px Verdana,Arial,sans-serif;fill:${p.ink}}
    .label{font:12px Verdana,Arial,sans-serif;fill:${p.muted}}
    .small{font:10px Verdana,Arial,sans-serif;fill:${p.muted}}
    .legend{font:10px Verdana,Arial,sans-serif;fill:${p.muted}}
  </style>
  <rect x="3" y="3" width="${width - 6}" height="${height - 6}" rx="22" fill="${p.background}" stroke="${p.border}" stroke-width="2"/>
  <circle cx="28" cy="34" r="13" fill="#75954C"/>
  ${flower(28, 34, 8, p, 10)}
  <text x="51" y="40" class="heading">${escapeXml(title)}</text>`;
}

function statsSvg(mode) {
  const p = palettes[mode];
  const values = [
    ["Commits", contributions.totalCommitContributions ?? 0, "#75954C"],
    ["Pull requests", contributions.totalPullRequestContributions ?? 0, "#D99A2B"],
    ["Stars received", totalStars, "#B87838"],
  ];
  const tiles = values.map(([label, value, accent], index) => {
    const x = 17 + index * 176;
    return `<rect x="${x}" y="70" width="164" height="116" rx="17" fill="${p.tile[index]}" stroke="${p.border}" stroke-width="1"/>
      <circle cx="${x + 22}" cy="94" r="5" fill="${accent}"/>
      <text x="${x + 36}" y="98" class="label">${label}</text>
      <text x="${x + 17}" y="145" class="value">${Number(value).toLocaleString("en-US")}</text>`;
  }).join("");
  const start = panelStart(560, 230, "MY GITHUB STATS", mode, `Live GitHub activity for ${username}: ${contributions.totalCommitContributions ?? 0} commits and ${contributions.totalPullRequestContributions ?? 0} pull requests during the contribution year, plus ${totalStars} stars across public non-fork repositories.`);
  return `${start}<text x="538" y="40" text-anchor="end" class="small">updated from GitHub ✦</text>${tiles}${flower(527, 204, 15, p, 10)}<text x="24" y="211" class="small">Activity totals · last year, with public repository stars</text></svg>`;
}

function languagesSvg(mode) {
  const p = palettes[mode];
  const barX = 24;
  const barY = 82;
  const barWidth = 512;
  const barHeight = 19;
  let cursor = barX;
  const bars = topLanguages.map((language, index) => {
    const width = index === topLanguages.length - 1
      ? barX + barWidth - cursor
      : Math.round((language.size / languageTotal) * barWidth);
    const element = `<rect x="${cursor}" y="${barY}" width="${Math.max(0, width)}" height="${barHeight}" fill="${p.segments[index]}"/>`;
    cursor += width;
    return element;
  }).join("");
  const legend = topLanguages.map((language, index) => {
    const col = index % 2;
    const row = Math.floor(index / 2);
    const x = 26 + col * 256;
    const y = 132 + row * 33;
    const percent = Math.round(language.percent);
    return `<circle cx="${x + 5}" cy="${y - 4}" r="5" fill="${p.segments[index]}"/><text x="${x + 17}" y="${y}" class="label">${escapeXml(language.name)} · ${percent}%</text>`;
  }).join("");
  const body = topLanguages.length
    ? `<rect x="${barX}" y="${barY}" width="${barWidth}" height="${barHeight}" rx="9.5" fill="${p.tile[0]}"/>${bars}${legend}<text x="25" y="211" class="small">Share of language bytes across public, non-fork repositories</text>`
    : `<text x="24" y="105" class="label">No public repository language data is available yet.</text>`;
  const start = panelStart(560, 230, "TOP LANGUAGES", mode, `Top programming languages across ${username}'s public non-fork repositories, ranked by source-code bytes. ${topLanguages.map((language) => `${language.name}: ${Math.round(language.percent)} percent`).join("; ")}.`);
  return `${start}<text x="538" y="40" text-anchor="end" class="small">repository language mix</text>${body}</svg>`;
}

function calendarSvg(mode) {
  const p = palettes[mode];
  const gridX = 39;
  const gridY = 80;
  const step = 8;
  const cell = 6;
  const squares = [];
  const monthLabels = [];

  calendar.weeks.forEach((week, weekIndex) => {
    const x = gridX + weekIndex * step;
    const firstDay = week.contributionDays?.[0]?.date;
    const month = firstDay ? Number(firstDay.slice(5, 7)) : 0;
    const prevDay = weekIndex ? calendar.weeks[weekIndex - 1].contributionDays?.[0]?.date : null;
    const prevMonth = prevDay ? Number(prevDay.slice(5, 7)) : -1;
    if (month && month !== prevMonth) {
      const label = new Intl.DateTimeFormat("en", { month: "short", timeZone: "UTC" }).format(new Date(`${firstDay}T12:00:00Z`));
      monthLabels.push(`<text x="${x}" y="69" class="small">${label}</text>`);
    }
    for (const day of week.contributionDays ?? []) {
      const row = new Date(`${day.date}T12:00:00Z`).getUTCDay();
      const level = levelIndex[day.contributionLevel] ?? 0;
      const titleText = `${day.contributionCount} contribution${day.contributionCount === 1 ? "" : "s"} on ${day.date}`;
      squares.push(`<rect x="${x}" y="${gridY + row * step}" width="${cell}" height="${cell}" rx="1.8" fill="${p.levels[level]}"><title>${escapeXml(titleText)}</title></rect>`);
    }
  });

  const labels = [
    `<text x="9" y="93" class="small">Mon</text>`,
    `<text x="9" y="109" class="small">Wed</text>`,
    `<text x="9" y="125" class="small">Fri</text>`,
  ].join("");
  const legendNames = ["rest", "sprout", "bright", "bloom", "sunny"];
  const legend = legendNames.map((name, index) => {
    const x = 26 + index * 100;
    return `<rect x="${x}" y="174" width="10" height="10" rx="2.5" fill="${p.levels[index]}"/><text x="${x + 15}" y="183" class="legend">${name}</text>`;
  }).join("");
  const start = panelStart(560, 230, "SUNSHINE CONTRIBUTIONS", mode, `Live GitHub contribution calendar for ${username}. ${calendar.totalContributions} contributions in the last year, shown in a sunflower gold and leaf green palette.`);
  return `${start}<text x="538" y="40" text-anchor="end" class="small">${calendar.totalContributions.toLocaleString("en-US")} · last year</text>${labels}${monthLabels.join("")}${squares.join("")}${flower(510, 111, 14, p, 10)}${bee(514, 151, .78, p)}${legend}<text x="538" y="211" text-anchor="end" class="small">little steps grow ✦</text></svg>`;
}

const { mkdir, writeFile } = await import("node:fs/promises");
await mkdir("dist", { recursive: true });
for (const mode of Object.keys(palettes)) {
  await writeFile(`dist/sunflower-stats-${mode}.svg`, statsSvg(mode), "utf8");
  await writeFile(`dist/sunflower-languages-${mode}.svg`, languagesSvg(mode), "utf8");
  await writeFile(`dist/sunflower-calendar-${mode}.svg`, calendarSvg(mode), "utf8");
}
