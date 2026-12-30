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
    "User-Agent": "anushka-profile-contribution-calendar",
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

const calendar = payload.data?.user?.contributionsCollection?.contributionCalendar;
if (!calendar?.weeks?.length) {
  throw new Error(`No contribution calendar was returned for ${username}.`);
}

const palettes = {
  light: {
    background: "#F8FCFF",
    panel: "#FFFFFF",
    border: "#B8DDF4",
    ink: "#07569B",
    muted: "#50799A",
    levels: ["#EAF4FA", "#B8E4FF", "#74C9F4", "#168DE2", "#07569B"],
  },
  dark: {
    background: "#081727",
    panel: "#0C2035",
    border: "#24547A",
    ink: "#F3FAFF",
    muted: "#A9D4EE",
    levels: ["#172C40", "#245B82", "#137FB8", "#1DADFC", "#A6E7FF"],
  },
};

const levelIndex = {
  NONE: 0,
  FIRST_QUARTILE: 1,
  SECOND_QUARTILE: 2,
  THIRD_QUARTILE: 3,
  FOURTH_QUARTILE: 4,
};
const width = 1120;
const height = 232;
const gridX = 148;
const gridY = 81;
const step = 14;
const cell = 10;

function escapeXml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&apos;");
}

function catMascot(palette) {
  return `
    <g transform="translate(1018 126)">
      <path d="M-34-11 -40-39 -17-24 0-29 17-24 40-39 34-11c9 7 14 17 14 28 0 21-18 31-48 31s-48-10-48-31c0-11 5-21 14-28Z" fill="#168DE2" stroke="${palette.border}" stroke-width="3"/>
      <ellipse cx="-17" cy="3" rx="9" ry="12" fill="#fff"/><ellipse cx="17" cy="3" rx="9" ry="12" fill="#fff"/>
      <circle cx="-15" cy="5" r="4.5" fill="#07569B"/><circle cx="15" cy="5" r="4.5" fill="#07569B"/>
      <circle cy="19" r="5.5" fill="#EF4444" stroke="#fff" stroke-width="1.5"/>
      <path d="M-12 29q12 11 24 0" fill="none" stroke="#fff" stroke-width="2.5" stroke-linecap="round"/>
      <path d="M0 40v6" stroke="#FFE58A" stroke-width="3"/><circle cy="49" r="6" fill="#FFE58A" stroke="#D8AC19" stroke-width="1.5"/>
      <path d="M-48 10h-13M48 10h13" stroke="${palette.muted}" stroke-width="2" stroke-linecap="round"/>
    </g>
    <g transform="translate(1080 177) rotate(-12)">
      <rect x="-14" y="-9" width="28" height="18" rx="5" fill="#FFE58A" stroke="#D8AC19" stroke-width="1.5"/>
      <path d="M-14-2h28M-4-9v18M6-9v18" stroke="#E9B92C" stroke-width="1"/>
    </g>`;
}

function makeSvg(mode) {
  const palette = palettes[mode];
  const parts = [];
  const monthLabels = [];

  calendar.weeks.forEach((week, weekIndex) => {
    const x = gridX + weekIndex * step;
    const firstDay = week.contributionDays?.[0]?.date;
    const month = firstDay ? Number(firstDay.slice(5, 7)) : 0;
    const prevDay = weekIndex ? calendar.weeks[weekIndex - 1].contributionDays?.[0]?.date : null;
    const prevMonth = prevDay ? Number(prevDay.slice(5, 7)) : -1;
    if (month && month !== prevMonth) {
      const label = new Intl.DateTimeFormat("en", { month: "short", timeZone: "UTC" }).format(
        new Date(`${firstDay}T12:00:00Z`),
      );
      monthLabels.push(`<text x="${x}" y="68" class="month">${label}</text>`);
    }

    week.contributionDays.forEach((day) => {
      const date = new Date(`${day.date}T12:00:00Z`);
      const column = date.getUTCDay();
      const index = levelIndex[day.contributionLevel] ?? 0;
      const title = `${day.contributionCount} contribution${day.contributionCount === 1 ? "" : "s"} on ${day.date}`;
      parts.push(
        `<rect x="${x}" y="${gridY + column * step}" width="${cell}" height="${cell}" rx="2.5" fill="${palette.levels[index]}"><title>${escapeXml(title)}</title></rect>`,
      );
    });
  });

  const legendItems = [
    [palette.levels[0], "nap mode"],
    [palette.levels[1], "tiny spark"],
    [palette.levels[2], "gadget warming"],
    [palette.levels[3], "portal powered"],
    [palette.levels[4], "debug sprint!"],
  ];
  const legend = legendItems
    .map(([color, label], index) => {
      const x = 148 + index * 160;
      return `<rect x="${x}" y="198" width="11" height="11" rx="3" fill="${color}"/><text x="${x + 17}" y="208" class="legend">${label}</text>`;
    })
    .join("");

  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img" aria-labelledby="title desc">
  <title id="title">${escapeXml(username)}’s live GitHub contribution calendar</title>
  <desc id="desc">A color-coded calendar of ${calendar.totalContributions} GitHub contributions in the last year, decorated with an original blue gadget-cat mascot.</desc>
  <style>
    .title{font:700 18px Verdana,Arial,sans-serif;fill:${palette.ink}}
    .total{font:700 13px Verdana,Arial,sans-serif;fill:${palette.ink}}
    .month{font:12px Verdana,Arial,sans-serif;fill:${palette.muted}}
    .legend{font:11px Verdana,Arial,sans-serif;fill:${palette.muted}}
    .note{font:11px Verdana,Arial,sans-serif;fill:${palette.muted}}
  </style>
  <rect x="4" y="4" width="${width - 8}" height="${height - 8}" rx="22" fill="${palette.background}" stroke="${palette.border}" stroke-width="2"/>
  <rect x="5" y="5" width="${width - 10}" height="48" rx="21" fill="${palette.panel}"/>
  <path d="M5 32v20h1110V32" fill="${palette.panel}"/>
  <path d="M5 54h1110" stroke="${palette.border}" stroke-width="1"/>
  <circle cx="30" cy="29" r="11" fill="#168DE2"/>
  <path d="m30 20 2.5 6 6.5.5-5 4.2 1.7 6.3-5.7-3.4-5.7 3.4 1.7-6.3-5-4.2 6.5-.5L30 20Z" fill="#FFE58A"/>
  <text x="51" y="35" class="title">ANUSHKA’S GADGET ACTIVITY</text>
  <text x="1040" y="35" text-anchor="end" class="total">${escapeXml(calendar.totalContributions)} contributions · last year</text>
  <text x="${gridX - 30}" y="90" class="month">Sun</text>
  <text x="${gridX - 30}" y="104" class="month">Mon</text>
  <text x="${gridX - 30}" y="132" class="month">Wed</text>
  <text x="${gridX - 30}" y="160" class="month">Fri</text>
  ${monthLabels.join("")}
  ${parts.join("")}
  ${catMascot(palette)}
  ${legend}
  <text x="1040" y="208" text-anchor="end" class="note">tiny commits count ✦</text>
</svg>`;
}

await import("node:fs/promises").then(async ({ mkdir, writeFile }) => {
  await mkdir("dist", { recursive: true });
  await writeFile("dist/contribution-calendar-light.svg", makeSvg("light"), "utf8");
  await writeFile("dist/contribution-calendar-dark.svg", makeSvg("dark"), "utf8");
});
