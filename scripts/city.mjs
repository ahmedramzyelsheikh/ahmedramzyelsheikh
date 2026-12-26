// Draws the last year of contributions as a 3D city, one block per day.
// Usage: GITHUB_TOKEN=... node scripts/city.mjs <login>
import { mkdirSync, writeFileSync } from 'node:fs';

const login = process.argv[2];
const token = process.env.GITHUB_TOKEN;
if (!login || !token) throw new Error('Usage: GITHUB_TOKEN=... node scripts/city.mjs <login>');

const query = `query($login: String!) {
  user(login: $login) {
    contributionsCollection {
      contributionCalendar {
        totalContributions
        weeks { contributionDays { date weekday contributionCount contributionLevel } }
      }
    }
  }
}`;

const response = await fetch('https://api.github.com/graphql', {
  method: 'POST',
  headers: { authorization: `Bearer ${token}`, 'user-agent': 'contribution-city' },
  body: JSON.stringify({ query, variables: { login } }),
});
const body = await response.json();
if (!response.ok || body.errors || !body.data?.user) {
  throw new Error(`GitHub API error ${response.status}: ${JSON.stringify(body.errors ?? body.message)}`);
}
const { totalContributions, weeks } = body.data.user.contributionsCollection.contributionCalendar;

const LEVELS = ['NONE', 'FIRST_QUARTILE', 'SECOND_QUARTILE', 'THIRD_QUARTILE', 'FOURTH_QUARTILE'];
const THEMES = {
  dark: { text: '#d1d7e0', muted: '#9198a1', blocks: ['#2a313c', '#1b4721', '#2b6a30', '#46954a', '#6bc46d'] },
  light: { text: '#1f2328', muted: '#59636e', blocks: ['#e6eaef', '#aceebb', '#4ac26b', '#2da44e', '#116329'] },
};

const HALF_WIDTH = 13;
const HALF_HEIGHT = 5.4;
const MAX_BLOCK = 92;
const GROUND = 4;

const days = weeks.flatMap((week, column) => week.contributionDays.map((day) => ({ ...day, column })));
const busiest = days.reduce((best, day) => (day.contributionCount > best.contributionCount ? day : best));

// The square root keeps quiet days visible next to very busy ones.
const blockHeight = (count) =>
  count === 0 ? GROUND : GROUND + 8 + (MAX_BLOCK - 8) * Math.sqrt(count / busiest.contributionCount);

const shade = (hex, factor) =>
  '#' + [1, 3, 5].map((i) => Math.round(parseInt(hex.slice(i, i + 2), 16) * factor).toString(16).padStart(2, '0')).join('');

const face = (points, fill) =>
  `<path d="M${points.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join('L')}Z" fill="${fill}"/>`;

function draw({ text, muted, blocks }) {
  const originX = 7 * HALF_WIDTH + 4;
  const originY = 34;
  const width = Math.ceil(originX + weeks.length * HALF_WIDTH + 4);
  const height = Math.ceil(originY + (weeks.length + 6) * HALF_HEIGHT + 12);
  const w = HALF_WIDTH * 0.88;
  const h = HALF_HEIGHT * 0.88;

  const city = days.map(({ column, weekday, contributionCount, contributionLevel }) => {
    const x = originX + (column - weekday) * HALF_WIDTH;
    const y = originY + (column + weekday) * HALF_HEIGHT;
    const top = y - blockHeight(contributionCount);
    const color = blocks[LEVELS.indexOf(contributionLevel)];
    return (
      face([[x - w, top], [x, top + h], [x, y + h], [x - w, y]], shade(color, 0.8)) +
      face([[x + w, top], [x, top + h], [x, y + h], [x + w, y]], shade(color, 0.62)) +
      face([[x, top - h], [x + w, top], [x, top + h], [x - w, top]], color)
    );
  });

  const total = totalContributions.toLocaleString('en-US');
  const date = new Date(busiest.date).toLocaleDateString('en-US', { month: 'long', day: 'numeric', timeZone: 'UTC' });
  const label = (x, y, anchor, big, small) =>
    `<text x="${x}" y="${y}" text-anchor="${anchor}" font-size="34" font-weight="600" fill="${text}">${big}</text>` +
    `<text x="${x}" y="${y + 22}" text-anchor="${anchor}" font-size="15" fill="${muted}">${small}</text>`;

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}" role="img" font-family="-apple-system,'Segoe UI',Helvetica,Arial,sans-serif">
<title>${total} contributions in the last year</title>
${city.join('\n')}
${label(width - 6, 40, 'end', total, 'contributions in the last year')}
${label(6, height - 44, 'start', busiest.contributionCount, `on the busiest day, ${date}`)}
</svg>
`;
}

mkdirSync('images', { recursive: true });
for (const [name, theme] of Object.entries(THEMES)) writeFileSync(`images/city-${name}.svg`, draw(theme));
console.log(`${totalContributions} contributions, busiest day ${busiest.date} (${busiest.contributionCount})`);
