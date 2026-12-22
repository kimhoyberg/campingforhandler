import type { Forhandler, Uge } from './data';
import { DAGE, aabneAendringer } from './data';
import { aktuellePerioder } from './tid';

const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');

/** Fuld adresse til en side, fx abs('/om/') → https://campingforhandler.dk/om/ (med evt. undermappe). */
export const abs = (path: string) => new URL(BASE + path, import.meta.env.SITE).href;

/** Fjerner undermappen fra en sti, så den kan bruges med abs(). */
export const udenBase = (pathname: string) => (BASE && pathname.startsWith(BASE) ? pathname.slice(BASE.length) || '/' : pathname);

/** Udgiveren af siden – bruges i WebSite og artikler. */
export const UDGIVER = { '@type': 'Organization', name: 'OffMode' };

export interface Crumb {
  navn: string;
  url: string;
}

export function breadcrumbLd(crumbs: Crumb[]) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: crumbs.map((c, i) => ({ '@type': 'ListItem', position: i + 1, name: c.navn, item: abs(c.url) })),
  };
}

export function itemListLd(navn: string, liste: Forhandler[]) {
  return {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    name: navn,
    numberOfItems: liste.length,
    itemListElement: liste.map((d, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      url: abs(`/forhandler/${d.slug}/`),
      name: d.navn,
    })),
  };
}

const SCHEMA_DAG: Record<string, string> = {
  mandag: 'Monday',
  tirsdag: 'Tuesday',
  onsdag: 'Wednesday',
  torsdag: 'Thursday',
  fredag: 'Friday',
  loerdag: 'Saturday',
  soendag: 'Sunday',
};

export function openingHoursLd(uge: Uge) {
  const spec: object[] = [];
  for (const { key } of DAGE) {
    const v = uge[key];
    if (!v || v === 'lukket') continue;
    for (const interval of v.split(', ')) {
      const [opens, closes] = interval.split('-');
      spec.push({ '@type': 'OpeningHoursSpecification', dayOfWeek: `https://schema.org/${SCHEMA_DAG[key]}`, opens, closes });
    }
  }
  return spec;
}

/** Ferie og ændrede tider i den form, Google forventer: lukket skrives som 00:00–00:00. */
export function specialHoursLd(d: Forhandler) {
  const spec: object[] = [];
  const idag = new Date().toISOString().slice(0, 10);
  for (const p of aktuellePerioder(d)) {
    if (p.afdeling === 'vaerksted' || p.tider === null || !p.til) continue;
    const gyldig = { validFrom: p.fra ?? idag, validThrough: p.til };
    const tilfoej = (tid: string, dag?: string) => {
      const base = { '@type': 'OpeningHoursSpecification', ...(dag ? { dayOfWeek: `https://schema.org/${SCHEMA_DAG[dag]}` } : {}), ...gyldig };
      if (tid === 'lukket') spec.push({ ...base, opens: '00:00', closes: '00:00' });
      else for (const i of tid.split(', ')) spec.push({ ...base, opens: i.split('-')[0], closes: i.split('-')[1] });
    };
    if (typeof p.tider === 'string') tilfoej(p.tider);
    else for (const [dag, tid] of Object.entries(p.tider)) tilfoej(tid, dag);
  }
  return spec;
}

/** Er butikken lige nu i en periode uden kendte tider eller uden slutdato, er de normale tider vildledende. */
const usikreTider = (d: Forhandler) => {
  const idag = new Date().toISOString().slice(0, 10);
  return aktuellePerioder(d).some((p) => p.afdeling !== 'vaerksted' && (p.tider === null || !p.til) && (!p.fra || p.fra <= idag));
};

export function businessLd(d: Forhandler) {
  const url = abs(`/forhandler/${d.slug}/`);
  const ld: Record<string, unknown> = {
    '@context': 'https://schema.org',
    '@type': 'AutomotiveBusiness',
    '@id': `${url}#forhandler`,
    name: d.navn,
    description: d.beskrivelse,
    url,
    address: {
      '@type': 'PostalAddress',
      streetAddress: d.adresse,
      postalCode: d.postnr,
      addressLocality: d.by,
      addressRegion: `Region ${d.region}`,
      addressCountry: 'DK',
    },
    geo: { '@type': 'GeoCoordinates', latitude: d.breddegrad, longitude: d.laengdegrad },
  };
  if (d.telefon) ld.telephone = `+45 ${d.telefon}`;
  if (d.email) ld.email = d.email;
  if (d.hjemmeside) ld.sameAs = [d.hjemmeside];
  if (d.cvr) ld.vatID = `DK${d.cvr}`;
  if (d.etableret) ld.foundingDate = String(d.etableret);
  const brands = [...new Set([...(d.nyeMaerkerCampingvogne ?? []), ...(d.nyeMaerkerAutocampere ?? []), ...(d.teltvogne ?? [])])];
  if (brands.length) ld.brand = brands.map((name) => ({ '@type': 'Brand', name }));
  ld.hasMap = `https://www.google.com/maps/search/?api=1&query=${d.breddegrad},${d.laengdegrad}`;
  ld.mainEntityOfPage = { '@type': 'WebPage', '@id': url, dateModified: d.sidstTjekket, inLanguage: 'da-DK' };
  // Har forhandleren ændret tiderne, uden at de er rettet her, giver vi ikke Google de gamle tider.
  const hours = aabneAendringer(d).includes('tider') || usikreTider(d) ? [] : openingHoursLd(d.aabningstider);
  if (hours.length) {
    ld.openingHoursSpecification = hours;
    const special = specialHoursLd(d);
    if (special.length) ld.specialOpeningHoursSpecification = special;
  }
  return ld;
}
