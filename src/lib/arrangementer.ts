import data from '../data/arrangementer.json';
import { forhandlere, type Forhandler } from './data';
import { abs } from './seo';

export interface Arrangement {
  id: string;
  titel: string;
  type: 'aabent-hus' | 'messe' | 'andet';
  forhandler: string | null;
  sted: { navn: string; adresse: string; postnr: string; by: string } | null;
  fra: string;
  til: string;
  tid: string | null;
  beskrivelse: string;
  kilde: string;
  tjekketDato: string;
}

export const TYPE_NAVN = { 'aabent-hus': 'Åbent hus', messe: 'Messe', andet: 'Arrangement' } as const;

const idag = new Date().toISOString().slice(0, 10);

/** Kommende og igangværende arrangementer, sorteret efter dato. Bygges ugentligt, og siden skjuler selv dem, der er overstået. */
export const arrangementer: Arrangement[] = (data as Arrangement[])
  .filter((a) => a.til >= idag)
  .sort((a, b) => a.fra.localeCompare(b.fra) || a.titel.localeCompare(b.titel, 'da'));

export const forhandlerFor = (a: Arrangement): Forhandler | null =>
  a.forhandler ? (forhandlere.find((d) => d.slug === a.forhandler) ?? null) : null;

export const arrangementerFor = (d: Forhandler) => arrangementer.filter((a) => a.forhandler === d.slug);

const DAGE = ['søndag', 'mandag', 'tirsdag', 'onsdag', 'torsdag', 'fredag', 'lørdag'];
const MDR = ['januar', 'februar', 'marts', 'april', 'maj', 'juni', 'juli', 'august', 'september', 'oktober', 'november', 'december'];
const dato = (iso: string) => new Date(`${iso}T12:00:00Z`);

/** Fx "lørdag 9. – søndag 10. januar 2027" eller "fredag 26. februar 2027". */
export function periode(a: Arrangement): string {
  const f = dato(a.fra);
  const t = dato(a.til);
  const dag = (d: Date) => `${DAGE[d.getUTCDay()]} ${d.getUTCDate()}.`;
  const slut = `${MDR[t.getUTCMonth()]} ${t.getUTCFullYear()}`;
  if (a.fra === a.til) return `${dag(f)} ${slut}`;
  const startMd = f.getUTCMonth() === t.getUTCMonth() && f.getUTCFullYear() === t.getUTCFullYear() ? '' : ` ${MDR[f.getUTCMonth()]}`;
  return `${dag(f)}${startMd} – ${dag(t)} ${slut}`;
}

export const tidTekst = (a: Arrangement) => (a.tid ? `kl. ${a.tid.replace(/:00/g, '').replace('-', '–')}` : null);

export const maanedNavn = (a: Arrangement) => {
  const f = dato(a.fra);
  return `${MDR[f.getUTCMonth()][0].toUpperCase()}${MDR[f.getUTCMonth()].slice(1)} ${f.getUTCFullYear()}`;
};

export function stedFor(a: Arrangement) {
  const d = forhandlerFor(a);
  if (d) return { navn: d.navn, adresse: d.adresse, postnr: d.postnr, by: d.by };
  return a.sted!;
}

export function eventLd(a: Arrangement) {
  const s = stedFor(a);
  const d = forhandlerFor(a);
  const [aabner, lukker] = a.tid ? a.tid.split('-') : [null, null];
  return {
    '@context': 'https://schema.org',
    '@type': 'Event',
    name: d ? `${a.titel} hos ${d.navn}` : a.titel,
    description: a.beskrivelse,
    startDate: aabner ? `${a.fra}T${aabner}` : a.fra,
    endDate: lukker ? `${a.til}T${lukker}` : a.til,
    eventStatus: 'https://schema.org/EventScheduled',
    eventAttendanceMode: 'https://schema.org/OfflineEventAttendanceMode',
    url: abs(`/aabent-hus/#${a.id}`),
    location: {
      '@type': 'Place',
      name: s.navn,
      address: { '@type': 'PostalAddress', streetAddress: s.adresse, postalCode: s.postnr, addressLocality: s.by, addressCountry: 'DK' },
    },
    ...(d ? { organizer: { '@type': 'Organization', name: d.navn, url: d.hjemmeside ?? abs(`/forhandler/${d.slug}/`) } } : {}),
  };
}
