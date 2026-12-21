// Henter de anonyme klik-tællere for alle forhandlere og gemmer et øjebliksbillede i statistik/klik.json.
// Skriver også statistik/README.md med en oversigt (i alt, seneste 7 og 30 dage).
// Kør: node scripts/klikstatistik.mjs
import { readFileSync, writeFileSync, readdirSync, existsSync } from 'node:fs';

const KLIK = { url: 'https://abacus.jasoncameron.dev', navnerum: 'campingforhandler-dk' };
const HANDLINGER = { vis: 'Visninger', tel: 'Ring', rute: 'Rute', web: 'Hjemmeside', mail: 'E-mail' };
const dir = 'src/data/forhandlere';
const forhandlere = readdirSync(dir)
  .filter((f) => f.endsWith('.json'))
  .map((f) => JSON.parse(readFileSync(`${dir}/${f}`, 'utf8')))
  .sort((a, b) => a.navn.localeCompare(b.navn, 'da'));

const vent = (ms) => new Promise((r) => setTimeout(r, ms));
async function hent(noegle) {
  for (let forsoeg = 0; forsoeg < 4; forsoeg++) {
    const res = await fetch(`${KLIK.url}/get/${KLIK.navnerum}/${noegle}`);
    if (res.status === 404) return 0;
    if (res.ok) return (await res.json()).value ?? 0;
    await vent(5000 * (forsoeg + 1));
  }
  throw new Error(`Kunne ikke hente ${noegle}`);
}

const idag = new Date().toISOString().slice(0, 10);
const nu = {};
for (const d of forhandlere) {
  const t = {};
  for (const h of Object.keys(HANDLINGER)) {
    const v = await hent(`${d.slug}_${h}`);
    if (v) t[h] = v;
    await vent(400); // Abacus tillader 30 kald pr. 10 sekunder
  }
  if (Object.keys(t).length) nu[d.slug] = t;
}

const fil = 'statistik/klik.json';
const historik = existsSync(fil) ? JSON.parse(readFileSync(fil, 'utf8')) : {};
historik[idag] = nu;
const datoer = Object.keys(historik).sort();
writeFileSync(fil, JSON.stringify(Object.fromEntries(datoer.map((k) => [k, historik[k]])), null, 1) + '\n');

// Seneste øjebliksbillede, der er mindst n dage gammelt
const foer = (n) => {
  const graense = new Date(Date.now() - n * 864e5).toISOString().slice(0, 10);
  const d = datoer.filter((x) => x <= graense).at(-1);
  return d ? historik[d] : null;
};
const sum = (t) => Object.entries(t ?? {}).filter(([h]) => h !== 'vis').reduce((a, [, v]) => a + v, 0);
const uge = foer(7);
const maaned = foer(30);

const linjer = [
  '# Klikstatistik',
  '',
  `Opdateret ${idag}. Tallene tæller visninger af forhandlersiden og klik på Ring, Rute, Hjemmeside og E-mail.`,
  'De er anonyme: ingen cookies og intet om den besøgende. Tests og robotter er så vidt muligt sorteret fra.',
  '',
  '"Klik" er summen af Ring, Rute, Hjemmeside og E-mail. "7 dage" og "30 dage" vises, når der er data nok.',
  '',
  `| Forhandler | Visninger | ${Object.values(HANDLINGER).slice(1).join(' | ')} | Klik i alt | Klik 7 dage | Klik 30 dage |`,
  `|---|${'---:|'.repeat(Object.keys(HANDLINGER).length + 3)}`,
];
const total = {};
for (const d of forhandlere) {
  const t = nu[d.slug] ?? {};
  for (const h of Object.keys(HANDLINGER)) total[h] = (total[h] ?? 0) + (t[h] ?? 0);
  const k = sum(t);
  const k7 = uge ? k - sum(uge[d.slug]) : '–';
  const k30 = maaned ? k - sum(maaned[d.slug]) : '–';
  linjer.push(`| ${d.navn} | ${Object.keys(HANDLINGER).map((h) => t[h] ?? 0).join(' | ')} | ${k} | ${k7} | ${k30} |`);
}
linjer.push(`| **I alt** | ${Object.keys(HANDLINGER).map((h) => `**${total[h]}**`).join(' | ')} | **${sum(total)}** | | |`, '');
writeFileSync('statistik/README.md', linjer.join('\n'));
console.log(`Klikstatistik: ${Object.keys(nu).length} forhandlere med tal, ${total.vis ?? 0} visninger, ${sum(total)} klik.`);
