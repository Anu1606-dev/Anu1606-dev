import { mkdir, writeFile } from "node:fs/promises";

const username = process.env.GITHUB_USER;
const token = process.env.GITHUB_TOKEN;

if (!username || !token) {
  throw new Error("GITHUB_USER and GITHUB_TOKEN are required.");
}

const query = `
  query ($login: String!) {
    user(login: $login) {
      contributionsCollection {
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
    }
  }
`;

const response = await fetch("https://api.github.com/graphql", {
  method: "POST",
  headers: {
    Authorization: `bearer ${token}`,
    "Content-Type": "application/json",
    "User-Agent": "anushka-profile-contributions",
  },
  body: JSON.stringify({ query, variables: { login: username } }),
});

if (!response.ok) throw new Error(`GitHub GraphQL returned HTTP ${response.status}.`);
const payload = await response.json();
if (payload.errors?.length) throw new Error(payload.errors.map((error) => error.message).join("; "));

const calendar = payload.data?.user?.contributionsCollection?.contributionCalendar;
if (!calendar?.weeks?.length) throw new Error(`No contribution calendar was returned for ${username}.`);

const palettes = {
  light: {
    background: "#FFFFFF", border: "#D8D4E0", ink: "#302A3D", muted: "#6F687C",
    levels: ["#F0EDF4", "#D9CDE7", "#BBA7D2", "#9579B8", "#D778A6"],
    cellStroke: "#E4DFEA",
  },
  dark: {
    background: "#17171E", border: "#3F3D4C", ink: "#F7F4FB", muted: "#B9B3C4",
    levels: ["#292631", "#51425E", "#735B87", "#9E7BB8", "#DE91B8"],
    cellStroke: "#34323D",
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
  return String(value).replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;").replaceAll("'", "&apos;");
}

function contributionCalendarSvg(mode) {
  const p = palettes[mode];
  const gridX = 42;
  const gridY = 83;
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
      const label = new Intl.DateTimeFormat("en", { month: "short", timeZone: "UTC" })
        .format(new Date(`${firstDay}T12:00:00Z`));
      monthLabels.push(`<text x="${x}" y="70" class="small">${label}</text>`);
    }

    for (const day of week.contributionDays ?? []) {
      const row = new Date(`${day.date}T12:00:00Z`).getUTCDay();
      const level = levelIndex[day.contributionLevel] ?? 0;
      const title = `${day.contributionCount} contribution${day.contributionCount === 1 ? "" : "s"} on ${day.date}`;
      squares.push(`<rect x="${x}" y="${gridY + row * step}" width="${cell}" height="${cell}" rx="3" fill="${p.levels[level]}" stroke="${p.cellStroke}" stroke-width=".7"><title>${escapeXml(title)}</title></rect>`);
    }
  });

  const weekdays = [["S", 0], ["M", 1], ["W", 3], ["F", 5], ["S", 6]]
    .map(([label, row]) => `<text x="20" y="${gridY + row * step + 10}" class="small">${label}</text>`).join("");
  const swatches = p.levels.map((color, index) =>
    `<rect x="${83 + index * 21}" y="223" width="13" height="13" rx="3" fill="${color}" stroke="${p.border}" stroke-width=".5"/>`,
  ).join("");
  const description = `Live GitHub contribution history for ${username}: ${calendar.totalContributions} contributions in the last year. Cell colors show daily activity.`;

  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="1120" height="258" viewBox="0 0 1120 258" role="img" aria-labelledby="title desc">
  <title id="title">GitHub contribution activity</title>
  <desc id="desc">${escapeXml(description)}</desc>
  <style>
    .heading{font:700 17px Verdana,Arial,sans-serif;fill:${p.ink}}
    .small{font:10px Verdana,Arial,sans-serif;fill:${p.muted}}
  </style>
  <rect x="3" y="3" width="1114" height="252" rx="18" fill="${p.background}" stroke="${p.border}" stroke-width="1.5"/>
  <text x="28" y="36" class="heading">Contribution activity</text>
  <text x="1090" y="35" text-anchor="end" class="small">${calendar.totalContributions.toLocaleString("en-US")} CONTRIBUTIONS · PAST YEAR</text>
  ${weekdays}${monthLabels.join("")}${squares.join("")}
  <text x="31" y="234" class="small">Less</text>${swatches}<text x="198" y="234" class="small">More</text>
  <text x="1090" y="244" text-anchor="end" class="small">Updated automatically from GitHub</text>
</svg>`;
}

await mkdir("dist", { recursive: true });
for (const mode of Object.keys(palettes)) {
  await writeFile(`dist/contribution-calendar-${mode}.svg`, contributionCalendarSvg(mode), "utf8");
}
