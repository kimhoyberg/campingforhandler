// Åbent nu? Rene funktioner uden data, så de kan bruges både ved buildet og i browseren.
// Rækkefølge: normal uge → helligdag → perioder (ferie, sæson). Den sidste periode, der dækker dagen, vinder.

export type DagKey = 'mandag' | 'tirsdag' | 'onsdag' | 'torsdag' | 'fredag' | 'loerdag' | 'soendag';
export const DAGKEYS: DagKey[] = ['mandag', 'tirsdag', 'onsdag', 'torsdag', 'fredag', 'loerdag', 'soendag'];
const DAGNAVN = ['mandag', 'tirsdag', 'onsdag', 'torsdag', 'fredag', 'lørdag', 'søndag'];
const MDR = ['januar', 'februar', 'marts', 'april', 'maj', 'juni', 'juli', 'august', 'september', 'oktober', 'november', 'december'];

/** "lukket" eller "10:00-16:00": gælder alle dage. null: tiderne er ikke oplyst. Objekt: kun de nævnte ugedage ændres. */
export type PeriodeTider = string | null | Partial<Record<DagKey, string>>;

/** Kompakt udgave af en forhandlers tider, som lægges på kortet som JSON. */
export interface TidData {
  /** Mandag–søndag */
  u: (string | null)[];
  /** Helligdage */
  h: string | null;
  /** Perioder: [fra, til, navn, tider]. fra null = allerede begyndt, til null = slutdatoen er ikke oplyst. */
  p: [string | null, string | null, string, PeriodeTider][];
  /** 1, når forhandlerens side viser nye tider, som ikke er rettet her endnu */
  x?: 1;
}

export interface Nu {
  iso: string;
  minut: number;
}

export interface Status {
  tilstand: 'aaben' | 'lukket' | 'ukendt';
  tekst: string;
}

const utc = (iso: string) => new Date(`${iso}T12:00:00Z`);
export const plusDage = (iso: string, n: number) => new Date(utc(iso).getTime() + n * 864e5).toISOString().slice(0, 10);
/** 0 = mandag … 6 = søndag */
export const ugedag = (iso: string) => (utc(iso).getUTCDay() + 6) % 7;
export const kortDato = (iso: string) => `${Number(iso.slice(8))}. ${MDR[Number(iso.slice(5, 7)) - 1]}`;

/** Dato og klokkeslæt i Danmark, uanset hvor den besøgende er. */
export function danskNu(d = new Date()): Nu {
  const dele = Object.fromEntries(
    new Intl.DateTimeFormat('en-GB', {
      timeZone: 'Europe/Copenhagen',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      hourCycle: 'h23',
    })
      .formatToParts(d)
      .map((p) => [p.type, p.value]),
  );
  return { iso: `${dele.year}-${dele.month}-${dele.day}`, minut: Number(dele.hour) * 60 + Number(dele.minute) };
}

function paaskedag(aar: number): string {
  const a = aar % 19;
  const b = Math.floor(aar / 100);
  const c = aar % 100;
  const h = (19 * a + b - Math.floor(b / 4) - Math.floor((b - Math.floor((b + 8) / 25) + 1) / 3) + 15) % 30;
  const l = (32 + 2 * (b % 4) + 2 * Math.floor(c / 4) - h - (c % 4)) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const n = h + l - 7 * m + 114;
  return `${aar}-${String(Math.floor(n / 31)).padStart(2, '0')}-${String((n % 31) + 1).padStart(2, '0')}`;
}

/** Navnet på en dansk helligdag. "saerlig" er jul og nytår m.m.: her gælder de normale
 *  helligdagstider sjældent, så vi lover ikke, at der er åbent. */
export function helligdag(iso: string): { navn: string; saerlig: boolean } | null {
  const faste: Record<string, [string, boolean]> = {
    '01-01': ['Nytårsdag', true],
    '06-05': ['Grundlovsdag', true],
    '12-24': ['Juleaftensdag', true],
    '12-25': ['1. juledag', true],
    '12-26': ['2. juledag', true],
    '12-31': ['Nytårsaftensdag', true],
  };
  const f = faste[iso.slice(5)];
  if (f) return { navn: f[0], saerlig: f[1] };
  const p = paaskedag(Number(iso.slice(0, 4)));
  const bevaegelige: [number, string][] = [
    [-3, 'Skærtorsdag'],
    [-2, 'Langfredag'],
    [0, 'Påskedag'],
    [1, '2. påskedag'],
    [39, 'Kristi himmelfartsdag'],
    [49, 'Pinsedag'],
    [50, '2. pinsedag'],
  ];
  const b = bevaegelige.find(([n]) => plusDage(p, n) === iso);
  return b ? { navn: b[1], saerlig: false } : null;
}

/** Tiderne på en bestemt dato. tid null = ukendt. */
export function tiderPaa(t: TidData, iso: string): { tid: string | null; navn: string | null; til: string | null } {
  const dag = ugedag(iso);
  const h = helligdag(iso);
  let ud: { tid: string | null; navn: string | null; til: string | null } = { tid: t.u[dag], navn: null, til: null };
  // På en ugedag, hvor der altid er lukket, er der også lukket juleaftensdag m.m.
  if (h && !(h.saerlig && ud.tid === 'lukket')) ud = { tid: h.saerlig && t.h !== 'lukket' ? null : t.h, navn: h.navn, til: null };
  for (const [fra, til, navn, tider] of t.p) {
    if ((fra && iso < fra) || (til && iso > til)) continue;
    if (tider === null || typeof tider === 'string') ud = { tid: tider, navn, til };
    else if (!h && tider[DAGKEYS[dag]]) ud = { tid: tider[DAGKEYS[dag]]!, navn: null, til: null };
  }
  return ud;
}

const min = (kl: string) => Number(kl.slice(0, 2)) * 60 + Number(kl.slice(3, 5));
/** "10:00" → "10", "07:30" → "7.30" */
export const klok = (kl: string) => `${Number(kl.slice(0, 2))}${kl.slice(3, 5) === '00' ? '' : `.${kl.slice(3, 5)}`}`;
const intervaller = (tid: string) => tid.split(', ').map((i) => i.split('-') as [string, string]);
export const erAabenDag = (tid: string | null) => tid !== null && tid !== 'lukket';

export function status(t: TidData, nu: Nu = danskNu()): Status {
  if (t.x) return { tilstand: 'ukendt', tekst: 'Tiderne kan være ændret – ring først' };
  const idag = tiderPaa(t, nu.iso);
  if (idag.tid === null) return { tilstand: 'ukendt', tekst: idag.navn ? `${idag.navn} – ring først` : 'Åbningstid ikke oplyst – ring først' };
  if (idag.tid !== 'lukket') {
    for (const [aabner, lukker] of intervaller(idag.tid)) {
      if (nu.minut < min(aabner)) return { tilstand: 'lukket', tekst: `Lukket nu · åbner i dag kl. ${klok(aabner)}` };
      if (nu.minut < min(lukker)) return { tilstand: 'aaben', tekst: `Åbent nu · lukker kl. ${klok(lukker)}` };
    }
  }
  const lukketNavn = idag.tid === 'lukket' && idag.navn ? idag.navn : 'Lukket nu';
  let ukendte = 0;
  for (let i = 1; i <= 120 && ukendte < 10; i++) {
    const iso = plusDage(nu.iso, i);
    const { tid } = tiderPaa(t, iso);
    if (tid === null) ukendte++;
    if (!erAabenDag(tid)) continue;
    const hvornaar = i === 1 ? 'i morgen' : i < 7 ? DAGNAVN[ugedag(iso)] : kortDato(iso);
    return { tilstand: 'lukket', tekst: `${lukketNavn} · åbner ${hvornaar} kl. ${klok(intervaller(tid!)[0][0])}` };
  }
  if (idag.til) return { tilstand: 'lukket', tekst: `${lukketNavn} til og med ${kortDato(idag.til)}` };
  return { tilstand: 'lukket', tekst: `${lukketNavn} – ring og hør, hvornår de åbner` };
}

/** Den førstkommende lørdag (5) eller søndag (6). Er det lørdag i dag, er det i dag. */
export const naeste = (dag: 5 | 6, iso: string) => plusDage(iso, (dag - ugedag(iso) + 7) % 7);

export const tidTekst = (tid: string) => (tid === 'lukket' ? 'lukket' : intervaller(tid).map((i) => i.map(klok).join('–')).join(' og '));

/** Fx "hverdage 7.30–17" eller "lørdag lukket og søndag lukket". */
export function ugedagsTekst(tider: Partial<Record<DagKey, string>>): string {
  const dage = DAGKEYS.filter((k) => tider[k]);
  const ens = new Set(dage.map((k) => tider[k])).size === 1;
  if (ens && dage.length === 5 && !tider.loerdag && !tider.soendag) return `hverdage ${tidTekst(tider.mandag!)}`;
  if (ens) return `${dage.map((k) => DAGNAVN[DAGKEYS.indexOf(k)]).join(' og ')} ${tidTekst(tider[dage[0]]!)}`;
  return dage.map((k) => `${DAGNAVN[DAGKEYS.indexOf(k)]} ${tidTekst(tider[k]!)}`).join(', ');
}
