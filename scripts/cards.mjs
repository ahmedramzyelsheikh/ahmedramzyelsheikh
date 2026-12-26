// Draws the headings and link cards below the samurai. Run it after changing the lists here.
// Usage: node scripts/cards.mjs
import { mkdirSync, writeFileSync } from 'node:fs';
import { INK, MUTED, PAPER, RED, SUN, n, random, text, textWidth } from './ink.mjs';

const save = (name, width, height, title, body) => writeFileSync(`images/${name}.svg`,
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}" role="img"><title>${title}</title>${body}</svg>\n`);

// Many thin strokes next to each other look like one dry brush stroke.
function brush(point, count, spread, color, width = 2) {
  let strokes = '';
  for (let i = 0; i < count; i += 1) {
    strokes += `<path d="${point(random(-spread, spread), random(0, 1))}" fill="none" stroke="${color}" stroke-width="${n(random(width * 0.4, width * 1.6))}" stroke-linecap="round" opacity="${n(random(0.55, 1))}"/>`;
  }
  return strokes;
}

// ---------------------------------------------------------------- small paintings, about 200 x 160

const pictures = {
  heartbeat() {
    const line = (d) => `M-100 ${n(12 + d)}H-42L-30 ${n(-6 + d)}L-18 ${n(12 + d)}L-6 ${n(-56 + d)}L10 ${n(52 + d)}L22 ${n(12 + d)}H100`;
    return `<circle r="58" fill="${SUN}"/>${brush(line, 9, 3.2, INK, 2.6)}`;
  },
  wave() {
    let scales = '';
    for (let row = 0; row < 4; row += 1) {
      for (let column = -4; column <= 4; column += 1) {
        const x = column * 40 + (row % 2) * 20;
        const y = 32 + row * 17;
        scales += [21, 15, 9, 3.5].map((r, i) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${i % 2 ? PAPER : INK}"/>`).join('');
      }
    }
    return `<circle cy="-14" r="50" fill="${SUN}"/>${scales}`;
  },
  lanterns() {
    const lantern = (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M0-200V-38" stroke="${INK}" stroke-width="2.4"/><rect x="-16" y="-42" width="32" height="9" rx="2" fill="${INK}"/><path d="M-18-34Q-40 0-18 34H18Q40 0 18-34Z" fill="${SUN}"/><path d="M-26-20H26M-30-7H30M-30 7H30M-26 20H26" stroke="${INK}" stroke-width="1.6" opacity=".55"/><rect x="-16" y="33" width="32" height="8" rx="2" fill="${INK}"/><path d="M0 41V62M-4 46V58M4 46V58" stroke="${RED}" stroke-width="2.6"/></g>`;
    return lantern(-58, -22, 0.8) + lantern(52, -30, 0.66) + lantern(-2, 14, 1.12);
  },
  discs() {
    const disc = (y, top) => `<path d="M-52 ${y}V${y + 22}A52 16 0 0 0 52 ${y + 22}V${y}Z" fill="${INK}"/><ellipse cy="${y}" rx="52" ry="16" fill="${top}" stroke="${PAPER}" stroke-width="2.4"/>`;
    return disc(30, INK) + disc(0, INK) + disc(-30, SUN);
  },
  rabbit() {
    return `<circle cy="-4" r="60" fill="${SUN}"/><g fill="${INK}"><path d="M-38 58Q-52 14-14 4Q4-2 14-12Q8-30 22-38Q16-66 22-86Q32-72 31-42Q38-64 50-74Q52-54 38-36Q54-28 52-14Q46-4 34-3Q36 18 26 34Q30 50 40 58Z"/><circle cx="-40" cy="44" r="11"/></g><circle cx="38" cy="-20" r="2.6" fill="${PAPER}"/><path d="M-84 60Q0 50 84 60" stroke="${INK}" stroke-width="5" fill="none" stroke-linecap="round"/>`;
  },
  enso() {
    const circle = (d, t) => {
      const r = 50 + d;
      const from = -1.2 + t * 0.25;
      const to = from + 5.5 + t * 0.35;
      const at = (a) => `${n(r * Math.cos(a))} ${n(r * Math.sin(a))}`;
      return `M${at(from)}A${n(r)} ${n(r)} 0 1 1 ${at(to)}`;
    };
    return `${brush(circle, 34, 8, INK, 1.8)}<circle cx="0" cy="0" r="13" fill="${SUN}"/>`;
  },
};

// ---------------------------------------------------------------- cards

function wideCard({ file, title, about, tools, picture }) {
  const cut = brush((d) => `M${n(252 + d)}-6L${n(204 + d)} 166`, 9, 5, RED, 2.2);
  save(file, 900, 160, `${title}. ${about}`, `<clipPath id="c"><rect width="900" height="160" rx="12"/></clipPath><g clip-path="url(#c)">
<rect width="900" height="160" fill="${INK}"/><path d="M0 0H252L206 160H0Z" fill="${PAPER}"/><g transform="translate(112 82)">${pictures[picture]()}</g>
<path d="M252 0H900V160H206Z" fill="${INK}"/>${cut}
${text('display', 40, 290, 60, title, PAPER)}${text('regular', 21, 291, 95, about, PAPER)}${text('regular', 18, 291, 128, tools, MUTED)}</g>`);
}

function smallCard({ file, title, about, picture }) {
  save(file, 292, 250, `${title}. ${about}`, `<clipPath id="c"><rect width="292" height="250" rx="12"/></clipPath><g clip-path="url(#c)">
<rect width="292" height="250" fill="${PAPER}"/><g transform="translate(146 88) scale(.92)">${pictures[picture]()}</g>
<path d="M0 172L292 156V250H0Z" fill="${INK}"/>${brush((d) => `M-6 ${n(172 + d)}L298 ${n(156 + d)}`, 7, 3, RED, 2)}
${text('display', 25, 146, 206, title, PAPER, 'middle')}${text('regular', 17, 146, 232, about, MUTED, 'middle')}</g>`);
}

function heading(file, title) {
  const end = textWidth('display', 36, title) + 22;
  save(file, 900, 56, title, text('display', 36, 2, 42, title, '#d3213a') +
    brush((d, t) => `M${n(end + t * 14)} ${n(31 + d)}Q${n(end + 300)} ${n(27 + d * 1.6)} ${n(random(700, 896))} ${n(31 + d * 0.4)}`, 12, 3.4, '#d3213a', 1.2));
}

mkdirSync('images', { recursive: true });

heading('heading-projects', 'Projects');
wideCard({ file: 'tabibak', picture: 'heartbeat', title: 'Tabibak', about: 'Clinic API: appointments, doctor and patient chat, prescriptions', tools: 'ASP.NET Core 8, SQL Server, SignalR' });
wideCard({ file: 'storewave', picture: 'wave', title: 'StoreWave', about: 'Online store with a dashboard for each role and PayPal payments', tools: 'ASP.NET Core 9 MVC, SQL Server, SignalR' });
wideCard({ file: 'ecommerce', picture: 'lanterns', title: 'E-Commerce API', about: 'Products, basket, orders and Stripe payments', tools: 'ASP.NET Core 8, Redis, SQL Server' });

heading('heading-guides', 'Study guides');
smallCard({ file: 'database-internals', picture: 'discs', title: 'Database internals', about: 'Storage, indexes, transactions' });
smallCard({ file: 'rabbitmq', picture: 'rabbit', title: 'RabbitMQ with C#', about: 'From first message to production' });
smallCard({ file: 'problem-solving', picture: 'enso', title: 'Problem solving', about: 'Algorithms in C++, C# and Java' });

save('now', 900, 84, 'Now learning Rust and IoT systems', `<rect width="900" height="84" rx="12" fill="${INK}"/>${brush((d) => `M24 ${n(20 + d)}V${n(64 + d)}`, 5, 2, RED, 3)}${text('display', 27, 44, 52, 'Now learning', '#ff5a64')}${text('regular', 25, 44 + textWidth('display', 27, 'Now learning') + 16, 51, 'Rust and IoT systems', PAPER)}`);
