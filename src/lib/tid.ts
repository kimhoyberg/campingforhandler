// Forhandlerens tider som TidData: normal uge, helligdage, perioder og egne åbent hus-dage.
import type { Forhandler, Periode } from './data';
import { DAGE, aabneAendringer } from './data';
import { arrangementerFor } from './arrangementer';
import { plusDage, ugedagsTekst, tidTekst, kortDato, type TidData } from './aabent';

const idag = new Date().toISOString().slice(0, 10);

/** Perioder, der ikke er slut. */
export const aktuellePerioder = (d: Forhandler): Periode[] => d.perioder.filter((p) => !p.til || p.til >= idag);

export function tidData(d: Forhandler, afdeling: 'butik' | 'vaerksted' = 'butik'): TidData {
  const uge = afdeling === 'vaerksted' && d.aabningstiderVaerksted ? d.aabningstiderVaerksted : d.aabningstider;
  const t: TidData = {
    u: DAGE.map(({ key }) => uge[key]),
    h: uge.helligdage,
    p: aktuellePerioder(d)
      .filter((p) => p.afdeling === 'alle' || p.afdeling === afdeling)
      .map((p) => [p.fra, p.til, p.navn, p.tider]),
  };
  // Åbent hus i kalenderen gælder også, selv om der ellers er lukket den dag.
  if (afdeling === 'butik') for (const a of arrangementerFor(d)) if (a.tid && a.type === 'aabent-hus') t.p.push([a.fra, a.til, a.titel, a.tid]);
  if (aabneAendringer(d).includes('tider')) t.x = 1;
  return t;
}

const medAar = (iso: string) => `${kortDato(iso)} ${iso.slice(0, 4)}`;

/** Fx "Juleferie: lukket 12. december 2026 – 3. januar 2027." */
export function periodeTekst(p: Periode, medAfdeling = false): string {
  const hvem = medAfdeling && p.afdeling !== 'alle' ? ` (${p.afdeling === 'butik' ? 'butik' : 'værksted'})` : '';
  const naar =
    p.fra && p.til
      ? p.fra === p.til
        ? medAar(p.fra)
        : `${p.fra.slice(0, 4) === p.til.slice(0, 4) ? kortDato(p.fra) : medAar(p.fra)} – ${medAar(p.til)}`
      : p.til
        ? `til og med ${medAar(p.til)}`
        : `fra ${medAar(p.fra!)}`;
  if (p.tider === null) return `${p.navn}${hvem}: tiderne er ikke oplyst (${naar}). Ring før besøg.`;
  const slut = p.til ? '.' : '. Vi kender ikke datoen for genåbning, så ring før besøg.';
  if (typeof p.tider === 'string') return `${p.navn}${hvem}: ${p.tider === 'lukket' ? 'lukket' : `åbent ${tidTekst(p.tider)}`} ${naar}${slut}`;
  return `${p.navn}${hvem}: ${ugedagsTekst(p.tider)} ${naar}${slut}`;
}

/** Perioder, der er i gang eller begynder inden for tre måneder. */
export const visPerioder = (d: Forhandler) => aktuellePerioder(d).filter((p) => !p.fra || p.fra <= plusDage(idag, 92));
