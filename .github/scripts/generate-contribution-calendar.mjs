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
    "User-Agent": "anushka-arcade-profile-widgets",
  },
  body: JSON.stringify({ query, variables: { login: username } }),
});

if (!response.ok) throw new Error(`GitHub GraphQL returned HTTP ${response.status}.`);
const payload = await response.json();
if (payload.errors?.length) throw new Error(payload.errors.map((error) => error.message).join("; "));

const user = payload.data?.user;
const contributions = user?.contributionsCollection;
const calendar = contributions?.contributionCalendar;
if (!calendar?.weeks?.length) throw new Error(`No contribution calendar was returned for ${username}.`);

const repositories = (user.repositories?.nodes ?? []).filter((repo) => !repo.isFork);
const totalStars = repositories.reduce((sum, repo) => sum + (repo.stargazerCount ?? 0), 0);
const languageSizes = new Map();
for (const repo of repositories) {
  for (const edge of repo.languages?.edges ?? []) {
    if (edge.node?.name) languageSizes.set(edge.node.name, (languageSizes.get(edge.node.name) ?? 0) + edge.size);
  }
}
const languageTotal = [...languageSizes.values()].reduce((sum, size) => sum + size, 0);
const topLanguages = [...languageSizes.entries()]
  .map(([name, size]) => ({ name, size, percent: languageTotal ? (size / languageTotal) * 100 : 0 }))
  .sort((a, b) => b.size - a.size)
  .slice(0, 4);

const palettes = {
  light: {
    background: "#FCFBFF", panel: "#F8F7FF", border: "#C9BDF0", ink: "#2D214F", muted: "#675C83",
    levels: ["#EEEAF8", "#D3C9FF", "#A991FF", "#7F5CE8", "#E64EA9"],
    accents: ["#19AFCB", "#8055E8", "#E54FA9", "#D98B19"],
    tiles: ["#E7F7FC", "#F0E9FF", "#FFE8F5"],
  },
  dark: {
    background: "#0B0D18", panel: "#13172A", border: "#6551A6", ink: "#F5EDFF", muted: "#C5B9E2",
    levels: ["#191D32", "#303D63", "#287C9B", "#9655E8", "#FF4FC7"],
    accents: ["#4AE8FF", "#AB78FF", "#FF59CC", "#FFD166"],
    tiles: ["#172B3A", "#27203F", "#3A1E3A"],
  },
};

const levelIndex = { NONE: 0, FIRST_QUARTILE: 1, SECOND_QUARTILE: 2, THIRD_QUARTILE: 3, FOURTH_QUARTILE: 4 };

function escapeXml(value) {
  return String(value).replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;").replaceAll("'", "&apos;");
}

function pixelHeart(x, y, scale, color) {
  const blocks = [[1,0],[2,0],[4,0],[5,0],[0,1],[1,1],[2,1],[3,1],[4,1],[5,1],[6,1],[0,2],[1,2],[2,2],[3,2],[4,2],[5,2],[6,2],[1,3],[2,3],[3,3],[4,3],[5,3],[2,4],[3,4],[4,4],[3,5]];
  return `<g>${blocks.map(([col,row]) => `<rect x="${x + col * scale}" y="${y + row * scale}" width="${scale + .4}" height="${scale + .4}" fill="${color}"/>`).join("")}</g>`;
}

function panelStart(width, height, title, mode, description) {
  const p = palettes[mode];
  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img" aria-labelledby="title desc">
  <title id="title">${escapeXml(title)}</title><desc id="desc">${escapeXml(description)}</desc>
  <style>
    .heading{font:700 17px Verdana,Arial,sans-serif;fill:${p.ink}}
    .value{font:700 24px Verdana,Arial,sans-serif;fill:${p.ink}}
    .label{font:12px Verdana,Arial,sans-serif;fill:${p.muted}}
    .small{font:10px Verdana,Arial,sans-serif;fill:${p.muted}}
    .legend{font:11px Verdana,Arial,sans-serif;fill:${p.muted}}
  </style>
  <rect x="3" y="3" width="${width - 6}" height="${height - 6}" rx="22" fill="${p.background}" stroke="${p.border}" stroke-width="2"/>
  <path d="M18 19h23v-7h16m${width - 75} 190h-21v7h-15" fill="none" stroke="${p.accents[0]}" stroke-width="2" opacity=".75"/>
  <rect x="24" y="21" width="11" height="11" rx="3" fill="${p.accents[1]}"/><text x="48" y="34" class="heading">${escapeXml(title)}</text>`;
}

function statsSvg(mode) {
  const p = palettes[mode];
  const values = [
    ["Commits", contributions.totalCommitContributions ?? 0],
    ["Pull requests", contributions.totalPullRequestContributions ?? 0],
    ["Stars received", totalStars],
  ];
  const tiles = values.map(([label, value], index) => {
    const x = 17 + index * 176;
    return `<rect x="${x}" y="61" width="164" height="113" rx="16" fill="${p.tiles[index]}" stroke="${p.border}" stroke-width="1"/>
      <rect x="${x + 15}" y="77" width="8" height="8" rx="2" fill="${p.accents[index]}"/>
      <text x="${x + 31}" y="86" class="label">${escapeXml(label)}</text>
      <text x="${x + 15}" y="133" class="value">${Number(value).toLocaleString("en-US")}</text>
      <path d="M${x + 15} 151h${Math.min(128, Math.max(36, String(value).length * 19))}" stroke="${p.accents[index]}" stroke-width="3" stroke-linecap="round" opacity=".8"/>`;
  }).join("");
  const description = `Live GitHub statistics for ${username}: ${contributions.totalCommitContributions ?? 0} commits and ${contributions.totalPullRequestContributions ?? 0} pull requests in the last year, and ${totalStars} stars across public non-fork repositories.`;
  return `${panelStart(560, 218, "PLAYER STATS · LIVE", mode, description)}
    <text x="538" y="33" text-anchor="end" class="small">SYNCED FROM GITHUB</text>${tiles}
    <text x="24" y="199" class="small">Activity run: last 12 months · stars across public projects</text>${pixelHeart(518, 184, 3, p.accents[2])}</svg>`;
}

function languagesSvg(mode) {
  const p = palettes[mode];
  const x0 = 28;
  const barY = 75;
  const barWidth = 1064;
  const barHeight = 17;
  let cursor = x0;
  const segments = topLanguages.map((language, index) => {
    const width = index === topLanguages.length - 1
      ? x0 + barWidth - cursor
      : Math.round(language.size / languageTotal * barWidth);
    const markup = `<rect x="${cursor}" y="${barY}" width="${Math.max(1, width)}" height="${barHeight}" fill="${p.accents[index]}"/>`;
    cursor += width;
    return markup;
  }).join("");
  const legend = topLanguages.map((language, index) => {
    const x = 30 + index * 252;
    return `<rect x="${x}" y="119" width="10" height="10" rx="3" fill="${p.accents[index]}"/><text x="${x + 18}" y="129" class="label">${escapeXml(language.name)} · ${Math.round(language.percent)}%</text>`;
  }).join("");
  const body = topLanguages.length
    ? `<rect x="${x0}" y="${barY}" width="${barWidth}" height="${barHeight}" rx="8.5" fill="${p.levels[0]}"/><clipPath id="mix-${mode}"><rect x="${x0}" y="${barY}" width="${barWidth}" height="${barHeight}" rx="8.5"/></clipPath><g clip-path="url(#mix-${mode})">${segments}</g>${legend}`
    : `<text x="30" y="98" class="label">No public repository language data is available yet.</text>`;
  const languageText = topLanguages.map((language) => `${language.name} ${Math.round(language.percent)} percent`).join(", ");
  return `${panelStart(1120, 164, "SKILL TREE · LANGUAGE MIX", mode, `Language share across ${username}'s public non-fork repositories by source-code bytes: ${languageText}.`)}
    <text x="1090" y="33" text-anchor="end" class="small">PUBLIC REPOSITORIES · SOURCE BYTES</text>${body}
    <text x="30" y="151" class="small">Current build kit · React · TypeScript · Node.js · FastAPI · cloud and AI tooling</text></svg>`;
}

function pixelBot(x, y, p) {
  const cells = ["00111100","01111110","11011011","11111111","10111101","10100101","01011010","00100100"];
  return `<g>${cells.flatMap((row, r) => [...row].flatMap((bit, c) => bit === "1"
    ? [`<rect x="${x + c * 8}" y="${y + r * 8}" width="7" height="7" fill="${(r + c) % 4 === 0 ? p.accents[2] : p.accents[0]}"/>`]
    : [])).join("")}</g>
    <path d="M${x + 24} ${y - 9}v8m-4-8h8" stroke="${p.accents[3]}" stroke-width="2"/>`;
}

function contributionsSvg(mode) {
  const p = palettes[mode];
  const gridX = 41;
  const gridY = 84;
  const step = 18;
  const cell = 13;
  const squares = [];
  const monthLabels = [];

  calendar.weeks.forEach((week, weekIndex) => {
    const x = gridX + weekIndex * step;
    const firstDay = week.contributionDays?.[0]?.date;
    const month = firstDay ? Number(firstDay.slice(5, 7)) : 0;
    const previous = weekIndex ? calendar.weeks[weekIndex - 1].contributionDays?.[0]?.date : null;
    const previousMonth = previous ? Number(previous.slice(5, 7)) : -1;
    if (month && month !== previousMonth) {
      const label = new Intl.DateTimeFormat("en", { month: "short", timeZone: "UTC" }).format(new Date(`${firstDay}T12:00:00Z`));
      monthLabels.push(`<text x="${x}" y="72" class="small">${label}</text>`);
    }
    for (const day of week.contributionDays ?? []) {
      const row = new Date(`${day.date}T12:00:00Z`).getUTCDay();
      const level = levelIndex[day.contributionLevel] ?? 0;
      const title = `${day.contributionCount} contribution${day.contributionCount === 1 ? "" : "s"} on ${day.date}`;
      squares.push(`<rect x="${x}" y="${gridY + row * step}" width="${cell}" height="${cell}" rx="3" fill="${p.levels[level]}" stroke="${mode === "dark" ? "#252940" : "#DCD5EE"}" stroke-width=".7"><title>${escapeXml(title)}</title></rect>`);
    }
  });

  const weekdays = [["S",0],["M",1],["W",3],["F",5],["S",6]]
    .map(([label, row]) => `<text x="20" y="${gridY + row * step + 10}" class="small">${label}</text>`).join("");
  const levelNames = ["IDLE", "WARM UP", "ACTIVE", "COMBO", "HIGH SCORE"];
  const legend = levelNames.map((name, index) => {
    const x = 29 + index * 132;
    return `<rect x="${x}" y="222" width="11" height="11" rx="3" fill="${p.levels[index]}" stroke="${p.border}" stroke-width=".5"/><text x="${x + 18}" y="232" class="legend">${name}</text>`;
  }).join("");
  const description = `Live GitHub contribution game board for ${username}: ${calendar.totalContributions} contributions in the last year. Cell colors track GitHub contribution levels.`;
  return `${panelStart(1120, 264, "CONTRIBUTION QUEST · COMMIT GRID", mode, description)}
    <text x="1090" y="33" text-anchor="end" class="small">${calendar.totalContributions.toLocaleString("en-US")} CONTRIBUTIONS · LAST YEAR</text>
    ${weekdays}${monthLabels.join("")}${squares.join("")}${pixelBot(1036, 112, p)}${legend}
    <text x="1090" y="249" text-anchor="end" class="small">ONE COMMIT AT A TIME · KEEP THE RUN GOING</text></svg>`;
}

const { mkdir, writeFile } = await import("node:fs/promises");
await mkdir("dist", { recursive: true });
for (const mode of Object.keys(palettes)) {
  await writeFile(`dist/arcade-stats-${mode}.svg`, statsSvg(mode), "utf8");
  await writeFile(`dist/arcade-languages-${mode}.svg`, languagesSvg(mode), "utf8");
  await writeFile(`dist/arcade-contributions-${mode}.svg`, contributionsSvg(mode), "utf8");
}
