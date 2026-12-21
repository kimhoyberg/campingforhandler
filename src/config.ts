// Fælles indstillinger for siden. Ret her, så slår det igennem overalt.
export const SITE = {
  navn: 'Campingforhandler.dk',
  url: 'https://campingforhandler.dk',
  // Hvem der driver siden (vises på /om/, /privatliv/ og i footeren).
  drevetAf: 'OffMode',
  // Adressen som forhandlere og besøgende skriver til for rettelser og spørgsmål om data.
  rettelserEmail: 'hey@kimhoyberg.com',
};

// Cookiefri statistik (ingen cookie-banner nødvendig).
// Sæt `provider` til 'plausible' eller 'umami' og udfyld felterne for at slå det til.
// Står provider på null, indlæses der intet script.
export const ANALYTICS: {
  provider: 'plausible' | 'umami' | null;
  plausibleDomain: string;
  plausibleSrc: string;
  umamiSrc: string;
  umamiWebsiteId: string;
} = {
  provider: null,
  plausibleDomain: 'campingforhandler.dk',
  plausibleSrc: 'https://plausible.io/js/script.js',
  umamiSrc: 'https://cloud.umami.is/script.js',
  umamiWebsiteId: 'INDSÆT-UMAMI-WEBSITE-ID',
};

// Anonym klikstatistik pr. forhandler (visninger og klik på ring, rute, hjemmeside og e-mail).
// Tællerne ligger hos Abacus, en gratis tælletjeneste uden konto. Sæt til null for at slå det fra.
// Tallene hentes hver uge af .github/workflows/klikstatistik.yml og gemmes i statistik/.
export const KLIK: { url: string; navnerum: string } | null = {
  url: 'https://abacus.jasoncameron.dev',
  navnerum: 'campingforhandler-dk',
};
