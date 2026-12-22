// Tjekker at alle datafiler følger datamodellen. Kører automatisk før `npm run build`.
// Ved fejl stopper buildet, og fejlene skrives ud på dansk.
import { readFileSync, readdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const dataDir = join(root, 'src', 'data');
const errors = [];
const fejl = (fil, besked) => errors.push(`${fil}: ${besked}`);

const read = (path) => {
  try {
    return JSON.parse(readFileSync(path, 'utf8'));
  } catch (e) {
    fejl(path.replace(root + '/', ''), `kunne ikke læses som JSON (${e.message})`);
    return null;
  }
};

const REGIONER = ['Nordjylland', 'Midtjylland', 'Syddanmark', 'Sjælland', 'Hovedstaden'];
const DAGE = ['mandag', 'tirsdag', 'onsdag', 'torsdag', 'fredag', 'loerdag', 'soendag'];
const TID = /^\d{2}:\d{2}-\d{2}:\d{2}(, \d{2}:\d{2}-\d{2}:\d{2})*$/;
const DATO = /^\d{4}-\d{2}-\d{2}$/;
// web: en side på nettet (standard). forhandler: bekræftet direkte af forhandleren (mail/telefon).
// redaktion: kendt af redaktionen, fx ved eget besøg. De to sidste behøver ingen URL.
const KILDETYPER = ['web', 'forhandler', 'redaktion'];
const SLUG = /^[a-z0-9]+(-[a-z0-9]+)*$/;
const idag = new Date().toISOString().slice(0, 10);

const PRISYDELSER = ['gastest', 'fugttest', 'brugtvognstest', 'timepris'];

const isStr = (v) => typeof v === 'string' && v.trim().length > 0;
const isBool = (v) => typeof v === 'boolean';
const isUrl = (v) => isStr(v) && /^https?:\/\/[^\s]+$/.test(v);
const nullOr = (check) => (v) => v === null || check(v);
const isStrArr = (v) => Array.isArray(v) && v.every(isStr);

// --- maerker.json ---
const maerker = read(join(dataDir, 'maerker.json')) ?? [];
const maerkeNavne = new Set();
const maerkeSlugs = new Set();
for (const m of maerker) {
  const f = `maerker.json (${m?.navn ?? '?'})`;
  if (!isStr(m.navn)) fejl(f, 'mangler "navn"');
  if (!SLUG.test(m.slug ?? '')) fejl(f, `ugyldig slug "${m.slug}"`);
  if (!nullOr(isStr)(m.producentland)) fejl(f, '"producentland" skal være tekst eller null');
  if (!nullOr(isUrl)(m.link)) fejl(f, '"link" skal være en URL eller null');
  if (!isStr(m.tip)) fejl(f, 'mangler "tip" (unik tekst til mærkesiden)');
  if (maerkeSlugs.has(m.slug)) fejl(f, `slug "${m.slug}" findes flere gange`);
  maerkeNavne.add(m.navn);
  maerkeSlugs.add(m.slug);
}

// --- regioner.json ---
const regioner = read(join(dataDir, 'regioner.json')) ?? [];
for (const r of regioner) {
  const f = `regioner.json (${r?.navn ?? '?'})`;
  if (!REGIONER.includes(r.navn)) fejl(f, `ukendt region "${r.navn}"`);
  if (!SLUG.test(r.slug ?? '')) fejl(f, `ugyldig slug "${r.slug}"`);
  if (!isStr(r.intro)) fejl(f, 'mangler "intro"');
}
if (regioner.length !== REGIONER.length) fejl('regioner.json', `skal indeholde præcis ${REGIONER.length} regioner`);

// --- ydelser.json ---
const ydelser = read(join(dataDir, 'ydelser.json')) ?? [];
const ydelseIds = new Set(ydelser.map((y) => y.id));

// --- forhandlere ---
const FELTER = {
  slug: (v) => SLUG.test(v ?? ''),
  navn: isStr,
  adresse: isStr,
  postnr: (v) => /^\d{4}$/.test(v ?? ''),
  by: isStr,
  region: (v) => REGIONER.includes(v),
  breddegrad: (v) => typeof v === 'number' && v > 54.5 && v < 57.8,
  laengdegrad: (v) => typeof v === 'number' && v > 8 && v < 15.3,
  telefon: nullOr((v) => /^\d{2} \d{2} \d{2} \d{2}$/.test(v)),
  email: nullOr((v) => /^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test(v)),
  hjemmeside: nullOr(isUrl),
  aabningstider: (v) => v !== null && typeof v === 'object',
  aabningstiderVaerksted: (v) => v === null || typeof v === 'object',
  perioder: Array.isArray,
  nyeMaerkerCampingvogne: nullOr(isStrArr),
  nyeMaerkerAutocampere: nullOr(isStrArr),
  teltvogne: nullOr(isStrArr),
  saelgerBrugte: nullOr(isBool),
  saelgerAutocampere: nullOr(isBool),
  vaerksted: nullOr(isBool),
  ydelser: isStrArr,
  priser: Array.isArray,
  prisNote: nullOr(isStr),
  dcuTestcenter: nullOr(isBool),
  udlejning: nullOr(isBool),
  opbevaring: nullOr(isBool),
  webshop: nullOr(isBool),
  brancheforening: nullOr(isStrArr),
  cvr: nullOr((v) => /^\d{8}$/.test(v)),
  sammeFirma: nullOr((v) => isStrArr(v) && v.length > 0),
  etableret: nullOr((v) => Number.isInteger(v) && v >= 1900 && v <= new Date().getFullYear()),
  beskrivelse: isStr,
  kilder: (v) => Array.isArray(v) && v.length > 0,
  sidstTjekket: (v) => DATO.test(v ?? '') && v <= idag,
};

const checkUge = (f, navn, obj) => {
  if (obj === null) return;
  for (const key of Object.keys(obj)) {
    if (![...DAGE, 'helligdage', 'note'].includes(key)) fejl(f, `${navn}: ukendt felt "${key}"`);
  }
  for (const dag of [...DAGE, 'helligdage']) {
    if (!(dag in obj)) fejl(f, `${navn}: mangler "${dag}" (brug null hvis ukendt)`);
    const v = obj[dag];
    if (v !== null && v !== 'lukket' && !TID.test(v)) fejl(f, `${navn}.${dag}: "${v}" skal være fx "10:00-17:00", "lukket" eller null`);
  }
  if (!nullOr(isStr)(obj.note)) fejl(f, `${navn}.note skal være tekst eller null`);
};

const forhandlerDir = join(dataDir, 'forhandlere');
const filer = readdirSync(forhandlerDir).filter((f) => f.endsWith('.json'));
if (filer.length === 0) fejl('forhandlere/', 'ingen forhandlere fundet');
const slugs = new Set();

for (const fil of filer) {
  const f = `forhandlere/${fil}`;
  const d = read(join(forhandlerDir, fil));
  if (!d) continue;

  for (const key of Object.keys(d)) if (!(key in FELTER)) fejl(f, `ukendt felt "${key}"`);
  for (const [key, check] of Object.entries(FELTER)) {
    if (!(key in d)) fejl(f, `mangler feltet "${key}" (brug null hvis ukendt)`);
    else if (!check(d[key])) fejl(f, `feltet "${key}" har en ugyldig værdi: ${JSON.stringify(d[key])}`);
  }
  if (d.slug && fil !== `${d.slug}.json`) fejl(f, `filnavnet skal være "${d.slug}.json"`);
  if (slugs.has(d.slug)) fejl(f, `slug "${d.slug}" findes flere gange`);
  slugs.add(d.slug);

  checkUge(f, 'aabningstider', d.aabningstider ?? null);
  checkUge(f, 'aabningstiderVaerksted', d.aabningstiderVaerksted ?? null);

  // Ferie, sæson og andre afvigelser fra de normale tider
  (Array.isArray(d.perioder) ? d.perioder : []).forEach((p, i) => {
    const h = `perioder[${i}]`;
    for (const key of Object.keys(p)) if (!['fra', 'til', 'navn', 'afdeling', 'tider'].includes(key)) fejl(f, `${h}: ukendt felt "${key}"`);
    if (!isStr(p.navn)) fejl(f, `${h}.navn mangler, fx "Juleferie"`);
    for (const k of ['fra', 'til']) if (p[k] !== null && !DATO.test(p[k] ?? '')) fejl(f, `${h}.${k} skal være en dato (ÅÅÅÅ-MM-DD) eller null`);
    if (!p.fra && !p.til) fejl(f, `${h}: mindst én af "fra" og "til" skal være kendt`);
    if (p.fra && p.til && p.til < p.fra) fejl(f, `${h}: "til" ligger før "fra"`);
    if (!['butik', 'vaerksted', 'alle'].includes(p.afdeling)) fejl(f, `${h}.afdeling skal være butik, vaerksted eller alle`);
    if (p.afdeling === 'vaerksted' && !d.aabningstiderVaerksted) fejl(f, `${h}: værkstedet har ingen egne åbningstider`);
    const gyldig = (t) => t === 'lukket' || TID.test(t);
    if (!('tider' in p)) fejl(f, `${h}.tider mangler`);
    else if (p.tider !== null && typeof p.tider === 'object') {
      if (!Object.keys(p.tider).length) fejl(f, `${h}.tider er tom`);
      for (const [dag, t] of Object.entries(p.tider)) if (!DAGE.includes(dag) || !gyldig(t)) fejl(f, `${h}.tider: "${dag}": "${t}" er ugyldig`);
    } else if (p.tider !== null && !gyldig(p.tider)) fejl(f, `${h}.tider skal være "lukket", fx "10:00-14:00", null eller pr. ugedag`);
  });

  // Priser fra forhandlerens egen prisliste
  const prissat = new Set();
  (Array.isArray(d.priser) ? d.priser : []).forEach((p, i) => {
    const h = `priser[${i}]`;
    for (const key of Object.keys(p)) if (!['ydelse', 'kr', 'kilde', 'tjekketDato'].includes(key)) fejl(f, `${h}: ukendt felt "${key}"`);
    if (!PRISYDELSER.includes(p.ydelse)) fejl(f, `${h}.ydelse skal være en af: ${PRISYDELSER.join(', ')}`);
    if (prissat.has(p.ydelse)) fejl(f, `${h}: "${p.ydelse}" står to gange`);
    prissat.add(p.ydelse);
    if (typeof p.kr !== 'number' || p.kr < 100 || p.kr > 10000) fejl(f, `${h}.kr skal være et beløb i kroner inkl. moms`);
    if (!isUrl(p.kilde)) fejl(f, `${h}.kilde skal være en URL`);
    if (!DATO.test(p.tjekketDato ?? '') || p.tjekketDato > idag) fejl(f, `${h}.tjekketDato skal være en dato, ikke i fremtiden`);
  });

  for (const felt of ['nyeMaerkerCampingvogne', 'nyeMaerkerAutocampere', 'teltvogne']) {
    for (const m of d[felt] ?? []) if (!maerkeNavne.has(m)) fejl(f, `${felt}: mærket "${m}" findes ikke i maerker.json`);
  }
  for (const y of d.ydelser ?? []) if (!ydelseIds.has(y)) fejl(f, `ydelser: "${y}" findes ikke i ydelser.json`);

  const saetninger = (d.beskrivelse ?? '').split(/[.!?](\s|$)/).filter((s) => s && s.trim().length > 3).length;
  if (saetninger < 2 || saetninger > 3) fejl(f, `beskrivelse skal være 2-3 sætninger (fandt ${saetninger})`);

  (d.kilder ?? []).forEach((k, i) => {
    const type = k.type ?? 'web';
    if (!KILDETYPER.includes(type)) fejl(f, `kilder[${i}].type skal være en af: ${KILDETYPER.join(', ')}`);
    if (type === 'web' && !isUrl(k.url)) fejl(f, `kilder[${i}].url er ikke en gyldig URL`);
    if (type !== 'web' && !nullOr(isUrl)(k.url ?? null)) fejl(f, `kilder[${i}].url skal være en URL eller null`);
    for (const key of Object.keys(k)) if (!['url', 'hvad', 'tjekketDato', 'type'].includes(key)) fejl(f, `kilder[${i}]: ukendt felt "${key}"`);
    if (!isStr(k.hvad)) fejl(f, `kilder[${i}].hvad mangler`);
    if (!DATO.test(k.tjekketDato ?? '') || k.tjekketDato > idag) fejl(f, `kilder[${i}].tjekketDato skal være en dato (ÅÅÅÅ-MM-DD), ikke i fremtiden`);
  });
}

// sammeFirma skal pege på forhandlere, der findes, og gå begge veje.
const alle = new Map(filer.map((fil) => [fil.replace('.json', ''), read(join(forhandlerDir, fil))]));
for (const [slug, d] of alle) {
  for (const s of d?.sammeFirma ?? []) {
    if (!alle.has(s)) fejl(`forhandlere/${slug}.json`, `sammeFirma: "${s}" findes ikke`);
    else if (!(alle.get(s).sammeFirma ?? []).includes(slug)) fejl(`forhandlere/${s}.json`, `sammeFirma mangler "${slug}" (koblingen skal gå begge veje)`);
  }
}

// aendringer.json skrives af kildetjekket: forhandlere med ændringer, som ikke er rettet endnu
const aendringer = read(join(dataDir, 'aendringer.json')) ?? {};
for (const [slug, a] of Object.entries(aendringer)) {
  if (!alle.has(slug)) fejl('aendringer.json', `"${slug}" findes ikke`);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(a?.siden ?? '')) fejl('aendringer.json', `"${slug}": siden skal være en dato`);
  for (const f of a?.felter ?? []) if (!['tider', 'maerker', 'ydelser'].includes(f)) fejl('aendringer.json', `"${slug}": ukendt felt "${f}"`);
}

// arrangementer.json: åbent hus og messer
const arr = read(join(dataDir, 'arrangementer.json')) ?? [];
const ider = new Set();
for (const a of arr) {
  const h = `arrangementer.json: "${a?.id}"`;
  if (!a?.id || ider.has(a.id)) fejl('arrangementer.json', `id mangler eller findes to gange: "${a?.id}"`);
  ider.add(a?.id);
  if (!a.titel) fejl(h, 'titel mangler');
  if (!['aabent-hus', 'messe', 'andet'].includes(a.type)) fejl(h, `ukendt type "${a.type}"`);
  if (a.forhandler !== null && !alle.has(a.forhandler)) fejl(h, `forhandleren "${a.forhandler}" findes ikke`);
  if (a.forhandler === null && !a.sted?.navn) fejl(h, 'sted skal udfyldes, når der ikke er en forhandler');
  if (!DATO.test(a.fra ?? '') || !DATO.test(a.til ?? '') || a.til < a.fra) fejl(h, 'fra og til skal være datoer, og til må ikke ligge før fra');
  if (a.tid !== null && !/^\d{2}:\d{2}-\d{2}:\d{2}$/.test(a.tid ?? '')) fejl(h, 'tid skal være "10:00-16:00" eller null');
  if (!/^https?:\/\//.test(a.kilde ?? '')) fejl(h, 'kilde skal være en adresse');
  if (!DATO.test(a.tjekketDato ?? '')) fejl(h, 'tjekketDato skal være en dato');
}

if (errors.length) {
  console.error(`\nDatatjek fejlede (${errors.length} fejl):\n`);
  for (const e of errors) console.error('  ✗ ' + e);
  console.error('\nRet fejlene i src/data og kør igen.\n');
  process.exit(1);
}
console.log(`Datatjek OK: ${filer.length} forhandlere, ${maerker.length} mærker, ${regioner.length} regioner.`);
