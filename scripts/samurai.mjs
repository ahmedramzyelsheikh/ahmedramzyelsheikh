// Paints the profile picture: an ink samurai above a year of GitHub activity.
// Usage: GITHUB_TOKEN=... node scripts/samurai.mjs <login>
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';

const login = process.argv[2];
const token = process.env.GITHUB_TOKEN;
if (!login || !token) throw new Error('Usage: GITHUB_TOKEN=... node scripts/samurai.mjs <login>');

const PAPER = '#f4ecdc';
const INK = '#111';
const RED = '#c8102e';
const SUN = '#d7192f';
const MUTED = '#a89f91';
const CELLS = ['#2a2624', '#5e1a22', '#9a1f2e', '#d3213a', '#ff5a64'];
const LEVELS = ['NONE', 'FIRST_QUARTILE', 'SECOND_QUARTILE', 'THIRD_QUARTILE', 'FOURTH_QUARTILE'];
const WIDTH = 900;
const HEIGHT = 850;

// ---------------------------------------------------------------- data

async function loadCalendar() {
  const query = `query($login: String!) { user(login: $login) { contributionsCollection { contributionCalendar {
    totalContributions
    weeks { contributionDays { date weekday contributionCount contributionLevel } }
  } } } }`;
  const response = await fetch('https://api.github.com/graphql', {
    method: 'POST',
    headers: { authorization: `Bearer ${token}`, 'user-agent': 'profile-samurai' },
    body: JSON.stringify({ query, variables: { login } }),
  });
  const body = await response.json();
  if (!response.ok || body.errors || !body.data?.user) {
    throw new Error(`GitHub API error ${response.status}: ${JSON.stringify(body.errors ?? body.message)}`);
  }
  return body.data.user.contributionsCollection.contributionCalendar;
}

function summarize(days) {
  let busiest = days[0];
  let active = 0;
  let streak = 0;
  let longest = 0;
  for (const day of days) {
    if (day.contributionCount > busiest.contributionCount) busiest = day;
    if (day.contributionCount > 0) active += 1;
    streak = day.contributionCount > 0 ? streak + 1 : 0;
    longest = Math.max(longest, streak);
  }
  return { busiest, active, longest };
}

// ---------------------------------------------------------------- drawing helpers

// A fixed seed keeps the painting identical from one day to the next.
let seed = 7;
const random = (min, max) => {
  seed = (seed * 16807) % 2147483647;
  return min + ((max - min) * seed) / 2147483647;
};
const n = (value) => +value.toFixed(1);

// Text is drawn as shapes, so it looks the same on every device.
const glyphs = JSON.parse(readFileSync(new URL('./glyphs.json', import.meta.url), 'utf8'));
const textWidth = (font, size, value) =>
  [...value].reduce((sum, char) => sum + glyphs[font][char][0], 0) * (size / 100);

function text(font, size, x, y, value, fill, anchor = 'start') {
  const shift = { start: 0, middle: 0.5, end: 1 }[anchor];
  let pen = 0;
  const shapes = [...value].map((char) => {
    const [advance, path] = glyphs[font][char];
    const shape = path ? `<path transform="translate(${n(pen)})" d="${path}"/>` : '';
    pen += advance;
    return shape;
  });
  const left = x - textWidth(font, size, value) * shift;
  return `<g fill="${fill}" transform="translate(${n(left)} ${y}) scale(${size / 100})">${shapes.join('')}</g>`;
}

const monthDay = (date) =>
  new Date(date).toLocaleDateString('en-US', { month: 'long', day: 'numeric', timeZone: 'UTC' });

// ---------------------------------------------------------------- the painting

function mountains(baseline, phase, fill, opacity) {
  let path = `M0 480V${baseline}`;
  for (let x = 0; x <= WIDTH; x += 15) {
    const big = Math.abs(Math.sin(x * 0.0062 + phase)) * 78;
    const small = Math.abs(Math.sin(x * 0.021 + phase * 2)) * 24;
    path += `L${x} ${n(baseline - big - small - random(0, 8))}`;
  }
  return `<path d="${path}V480Z" fill="${fill}" opacity="${opacity}"/>`;
}

const torii = `<g fill="${RED}" transform="translate(112 266) scale(.8)">
<path d="M0 0Q75 13 150 0L157-15Q75 0-7-15Z"/><path d="M8 24H142V34H8Z"/><path d="M25 4L18 134H32L37 4Z"/><path d="M113 4L118 134H132L125 4Z"/><path d="M69 6H81V28H69Z"/></g>`;

function birds() {
  const flock = [[300, 214, 1], [326, 200, 0.8], [350, 220, 0.7], [276, 232, 0.6], [372, 204, 0.5]];
  return flock.map(([x, y, s]) =>
    `<path transform="translate(${x} ${y}) scale(${s})" d="M-14-5Q-6-9 0 0Q6-9 14-5Q6-5 0 4Q-6-5-14-5Z" fill="${INK}"/>`).join('');
}

function slash() {
  let strokes = '<path d="M34 434Q440 250 897 32Q480 298 34 434Z" fill="#111"/>';
  for (let i = 0; i < 44; i += 1) {
    const start = random(0, 0.55);
    const spread = random(-17, 17);
    const color = random(0, 1) > 0.55 ? PAPER : INK;
    strokes += `<path d="M${n(140 + start * 300)} ${n(392 - start * 165 + spread)}Q470 ${n(236 + spread * 1.5)} ${n(random(840, 892))} ${n(60 + spread * 0.7)}" stroke="${color}" stroke-width="${n(random(0.6, 2.6))}" fill="none" opacity="${n(random(0.4, 1))}"/>`;
  }
  for (let i = 0; i < 80; i += 1) {
    const along = random(0, 1);
    const radius = random(0.5, 1) ** 4 * 7 + 0.6;
    strokes += `<circle cx="${n(60 + along * 830)}" cy="${n(410 - along * 360 + random(-60, 60))}" r="${n(radius)}" fill="${random(0, 1) > 0.25 ? INK : RED}"/>`;
  }
  return `<g clip-path="url(#reveal)">${strokes}</g>`;
}

const samurai = `<ellipse cx="650" cy="422" rx="200" ry="28" fill="${PAPER}" opacity=".34" filter="url(#mist)"/>
<g transform="translate(640 426) scale(1.52)" stroke-linejoin="round">
<path d="M-24-76L-132-20L-129-17L-22-70Z" fill="#fff" stroke="${INK}" stroke-width="1.4"/>
<path class="glint" d="M-40-71L-52-65L-50-60L-38-66Z" fill="#fff" filter="url(#glow)" opacity="0"/>
<path d="M-31-81L-22-63" stroke="${INK}" stroke-width="5"/>
<path d="M-15 0L-19-70L-1-74L-2 0ZM3 0L1-74L19-70L16 0ZM-20 0h20v-6h-15ZM2 0h20l-5-6h-15Z" fill="${INK}"/>
<path d="M-23-126Q-29-118-31-96Q-34-84-28-74L-27-36Q-10-28 4-33Q28-40 44-30Q60-22 82-34Q62-46 48-64Q34-82 29-98Q28-118 21-126Q10-133 0-133Q-12-133-23-126Z" fill="${INK}" stroke="${PAPER}" stroke-width="1.3"/>
<path d="M0-34Q2-70 0-100M14-38Q14-60 9-80" stroke="${PAPER}" fill="none" opacity=".45"/>
<path d="M-13-146L-22-150L-16-155L-25-164L-13-163L-15-176L-4-168L4-181L8-169L21-176L17-164L31-163L20-156L28-148L16-147Q14-134 0-133Q-11-134-13-146Z" fill="${INK}" stroke="${PAPER}" stroke-width="1.1"/>
<g transform="translate(8 -130)"><g class="scarf" fill="${RED}">
<path d="M-23-8Q-8 0 8-9L10 0Q32-10 54 2Q76 14 104-2Q90 18 68 18Q46 18 32 8Q18 2 6 6Q-10 10-25 2Z"/>
<path d="M6 2Q28 8 42 24Q56 38 80 32Q64 46 46 38Q30 30 20 18Q12 10 2 8Z" opacity=".82"/></g></g></g>`;

function petals() {
  let shapes = '';
  for (let i = 0; i < 26; i += 1) {
    const petal = `<path transform="rotate(${n(random(0, 360))}) scale(${n(random(0.5, 1.2))})" d="M0 8Q7-2 0-9Q-7-2 0 8Z"/>`;
    const style = `animation-duration:${n(random(7, 13))}s;animation-delay:-${n(random(0, 13))}s`;
    shapes += `<g transform="translate(${n(random(590, 890))} ${n(random(20, 420))})"><g class="petal" style="${style}">${petal}</g></g>`;
  }
  return `<g fill="${RED}">${shapes}</g>`;
}

function seal() {
  const letters = [...'ラムジ'].map((char, i) => text('display', 30, 853, 338 + i * 29, char, PAPER, 'middle'));
  return `<rect x="830" y="304" width="46" height="126" rx="5" fill="${RED}"/>${letters.join('')}<path d="M851 402Q857 403 855 408L854 422Q852 424 851 421Z" fill="${PAPER}"/>`;
}

// ---------------------------------------------------------------- the numbers

function calendar(weeks) {
  const step = 15.15;
  const left = 66;
  const top = 562;
  let shapes = '';
  let month = -1;
  weeks.forEach((week, column) => {
    const x = left + column * step;
    const first = new Date(week.contributionDays[0].date);
    const later = weeks[column + 2]?.contributionDays[0].date;
    if (first.getUTCMonth() !== month) {
      month = first.getUTCMonth();
      if (later && new Date(later).getUTCMonth() === month) {
        shapes += text('regular', 14, n(x), top - 9, first.toLocaleDateString('en-US', { month: 'short', timeZone: 'UTC' }), MUTED);
      }
    }
    for (const day of week.contributionDays) {
      shapes += `<rect x="${n(x)}" y="${n(top + day.weekday * step)}" width="12" height="12" rx="2.5" fill="${CELLS[LEVELS.indexOf(day.contributionLevel)]}"/>`;
    }
  });
  ['Mon', 'Wed', 'Fri'].forEach((name, i) => {
    shapes += text('regular', 13, left - 8, n(top + (i * 2 + 1) * step + 10.5), name, MUTED, 'end');
  });
  return shapes;
}

function stats({ busiest, active, longest }) {
  const items = [
    [busiest.contributionCount, `on the busiest day, ${monthDay(busiest.date)}`],
    [active, 'days with work'],
    [longest, longest === 1 ? 'day in a row, the longest streak' : 'days in a row, the longest streak'],
  ];
  return items.map(([value, label], i) => {
    const x = [32, 450, 868][i];
    const anchor = ['start', 'middle', 'end'][i];
    return text('display', 62, x, 780, String(value), i === 0 ? '#ff5a64' : PAPER, anchor) +
      text('regular', 17, x, 810, label, MUTED, anchor);
  }).join('');
}

// ---------------------------------------------------------------- put it together

const { totalContributions, weeks } = await loadCalendar();
const summary = summarize(weeks.flatMap((week) => week.contributionDays));
const total = totalContributions.toLocaleString('en-US');

const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${WIDTH} ${HEIGHT}" width="${WIDTH}" height="${HEIGHT}" role="img">
<title>Ahmed Ramzy, backend engineer and ECPC finalist. ${total} contributions in the last year.</title>
<style>
@media (prefers-reduced-motion: no-preference) {
  .wipe { animation: wipe .9s cubic-bezier(.7,0,.2,1) .3s backwards }
  .petal { animation: fall 10s linear infinite }
  .scarf { animation: wave 3.2s ease-in-out infinite alternate }
  .glint { animation: glint 6s ease-in 1.4s infinite }
}
@keyframes wipe { from { transform: scaleX(0) } }
@keyframes fall { from { transform: translate(60px,-150px) rotate(0); opacity: 0 } 15%, 80% { opacity: 1 } to { transform: translate(-90px,190px) rotate(300deg); opacity: 0 } }
@keyframes wave { from { transform: rotate(-3deg) } to { transform: rotate(5deg) scaleY(1.08) } }
@keyframes glint { 0% { transform: translate(8px,-4px); opacity: 0 } 3% { opacity: 1 } 11% { transform: translate(-78px,41px); opacity: 1 } 14%, 100% { transform: translate(-82px,43px); opacity: 0 } }
</style>
<defs>
<linearGradient id="wash" x1="0" y1="0" x2="0" y2="1"><stop offset=".35" stop-color="#222"/><stop offset="1" stop-color="#222" stop-opacity=".05"/></linearGradient>
<filter id="mist" x="-50%" y="-100%" width="200%" height="300%"><feGaussianBlur stdDeviation="9"/></filter>
<filter id="glow" x="-200%" y="-200%" width="500%" height="500%"><feGaussianBlur stdDeviation="2.4" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
<clipPath id="reveal"><rect class="wipe" width="${WIDTH}" height="480"/></clipPath>
<clipPath id="page"><rect width="${WIDTH}" height="${HEIGHT}" rx="12"/></clipPath>
<clipPath id="scene"><rect width="${WIDTH}" height="470"/></clipPath>
</defs>
<g clip-path="url(#page)">
<rect width="${WIDTH}" height="${HEIGHT}" fill="${INK}"/>
<g clip-path="url(#scene)">
<rect width="${WIDTH}" height="470" fill="${PAPER}"/>
<circle cx="640" cy="196" r="152" fill="${SUN}"/>
${mountains(330, 0.4, 'url(#wash)', 0.35)}${mountains(372, 2.1, 'url(#wash)', 0.6)}${mountains(425, 3.7, INK, 1)}
${birds()}${torii}${slash()}${samurai}${petals()}${seal()}
</g>
${text('display', 74, 36, 106, 'AHMED RAMZY', INK)}
${text('regular', 24, 41, 142, 'Backend engineer, ECPC finalist', INK)}
${text('display', 40, 32, 518, total, PAPER)}
${text('bold', 25, 32 + textWidth('display', 40, total) + 12, 517, 'contributions in the last year', PAPER)}
${calendar(weeks)}
<path d="M32 700H868" stroke="#3a3430"/>
${stats(summary)}
</g>
</svg>
`;

mkdirSync('images', { recursive: true });
writeFileSync('images/samurai.svg', svg);
console.log(`${total} contributions, ${summary.active} days, longest streak ${summary.longest}`);
