// Tekstudgaver af siden til sprogmodeller (llms.txt-forslaget: https://llmstxt.org/).
import { forhandlere, maerker, regioner, forhandlereForMaerke, forhandlereForRegion, DAGE, formatDato, aabneAendringer, PRISYDELSER, kroner, type Forhandler, type Uge } from './data';
import { services, servicesFor, forhandlereForService } from './services';
import { abs } from './seo';
import { SITE } from '../config';
import { visPerioder, periodeTekst } from './tid';
import { arrangementer, forhandlerFor, periode, tidTekst, stedFor } from './arrangementer';

const kl = (t: string) => t.replace(/^0?(\d{1,2}):(\d{2})$/, (_, h, m) => (m === '00' ? h : `${h}.${m}`));
const tid = (v: string | null) =>
  v === null ? 'ukendt' : v === 'lukket' ? 'lukket' : v.split(', ').map((i) => i.split('-').map(kl).join('–')).join(' og ');

function uge(u: Uge): string {
  const linjer = DAGE.map(({ key, navn }) => `${navn} ${tid(u[key])}`).join(', ');
  if (u.helligdage) return `${linjer}, helligdage ${tid(u.helligdage)}${u.note ? `. ${u.note}` : ''}`;
  return u.note ? `${linjer}. ${u.note}` : linjer;
}

export function forhandlerMd(d: Forhandler): string {
  const nye = [...new Set([...(d.nyeMaerkerCampingvogne ?? []), ...(d.nyeMaerkerAutocampere ?? [])])];
  const l = [
    `### ${d.navn}`,
    `- Side: ${abs(`/forhandler/${d.slug}/`)}`,
    `- Adresse: ${d.adresse}, ${d.postnr} ${d.by} (Region ${d.region})`,
  ];
  if (d.telefon) l.push(`- Telefon: ${d.telefon}`);
  if (d.hjemmeside) l.push(`- Hjemmeside: ${d.hjemmeside}`);
  l.push(`- Nye mærker: ${nye.length ? nye.join(', ') : 'ikke bekræftet'}`);
  if (d.teltvogne?.length) l.push(`- Teltvogne: ${d.teltvogne.join(', ')}`);
  const s = servicesFor(d).map((x) => x.kort);
  if (s.length) l.push(`- Værksted og service: ${s.join(', ')}`);
  l.push(`- Åbningstider: ${uge(d.aabningstider)}`);
  if (d.aabningstiderVaerksted) l.push(`- Værkstedets tider: ${uge(d.aabningstiderVaerksted)}`);
  for (const p of visPerioder(d)) l.push(`- ${periodeTekst(p, d.aabningstiderVaerksted !== null)}`);
  if (d.priser.length) l.push(`- Priser: ${d.priser.map((p) => `${PRISYDELSER.find((y) => y.id === p.ydelse)!.navn.toLowerCase()} ${kroner(p.kr)}`).join(', ')}${d.prisNote ? ` (${d.prisNote})` : ''}`);
  if (aabneAendringer(d).length) l.push('- Bemærk: Forhandlerens hjemmeside viser ændringer, som endnu ikke er rettet her.');
  l.push(`- Sidst tjekket: ${formatDato(d.sidstTjekket)}`);
  return l.join('\n');
}

const om = `${SITE.navn} er en gratis dansk oversigt over forhandlere af campingvogne, drevet af ${SITE.drevetAf}. Oplysningerne kommer først og fremmest fra forhandlernes egne hjemmesider, og hver forhandlerside viser kilder og dato for sidste tjek. Forhandlerne betaler ikke for at være med, og listen er sorteret alfabetisk. Ring gerne til forhandleren før besøg – især omkring jul og i lavsæsonen.`;

export function llmsTxt(): string {
  const nyeste = forhandlere.map((d) => d.sidstTjekket).sort().at(-1)!;
  return [
    `# ${SITE.navn}`,
    '',
    `> Oversigt over ${forhandlere.length} danske forhandlere af campingvogne med mærker, værksted, DCU-testcenter, åbningstider og kontakt. Senest opdateret ${formatDato(nyeste)}.`,
    '',
    om,
    '',
    '## Hele datasættet',
    `- [Alle forhandlere i tekst](${abs('/llms-full.txt')}): adresse, telefon, mærker, ydelser og åbningstider for hver forhandler`,
    '',
    '## Oversigter',
    `- [Kort over forhandlerne](${abs('/kort/')})`,
    `- [Alle forhandlere](${abs('/')}): kan filtreres på mærke, region, service og weekendåbent og sorteres efter afstand`,
    ...regioner
      .filter((r) => forhandlereForRegion(r).length > 0)
      .map((r) => `- [Forhandlere i ${r.navn}](${abs(`/region/${r.slug}/`)}): ${forhandlereForRegion(r).length} forhandlere`),
    ...maerker
      .filter((m) => forhandlereForMaerke(m).length > 0)
      .map((m) => `- [${m.navn}-forhandlere](${abs(`/maerke/${m.slug}/`)}): ${forhandlereForMaerke(m).length}`),
    ...services
      .filter((s) => forhandlereForService(s).length > 0)
      .map((s) => `- [${s.titel}](${abs(`/service/${s.slug}/`)}): ${forhandlereForService(s).length}`),
    '',
    '## Åbent hus og messer',
    `- [Kalender](${abs('/aabent-hus/')})`,
    ...arrangementer.map((a) => {
      const d = forhandlerFor(a);
      const s = stedFor(a);
      return `- ${a.titel}${d ? ` hos ${d.navn}` : ''}: ${periode(a)}${tidTekst(a) ? ` ${tidTekst(a)}` : ''}, ${s.adresse}, ${s.postnr} ${s.by}`;
    }),
    '',
    '## Guides',
    `- [Priser på gastest og fugttest](${abs('/priser/')}): priser fra værkstedernes egne prislister`,
    `- [Hvor tung en campingvogn må du trække?](${abs('/guide/koerekort-og-vaegt/')}): kørekort B, B+ og BE, påhængsvægt, elbil – med beregner`,
    `- [Køb af brugt campingvogn](${abs('/guide/brugt-campingvogn/')}): tjekliste, test for fugt, restgæld og reklamationsret`,
    '',
    '## Om siden',
    `- [Sådan tjekker vi oplysningerne](${abs('/om/')})`,
    `- [Ret oplysninger](${abs('/ret-oplysninger/')})`,
    '',
  ].join('\n');
}

export function llmsFullTxt(): string {
  const dele = [`# ${SITE.navn} – alle forhandlere`, '', om, ''];
  for (const r of regioner) {
    const liste = forhandlereForRegion(r);
    if (!liste.length) continue;
    dele.push(`## Region ${r.navn}`, '');
    for (const d of liste) dele.push(forhandlerMd(d), '');
  }
  return dele.join('\n');
}
