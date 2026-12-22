# Beslutninger

Valg truffet undervejs, og hvorfor.

## Teknik

- **Astro 5, statisk output, almindelig CSS.** Ingen Tailwind: én lille CSS-fil er nemmere at læse og giver ingen ekstra byggetrin. CSS lægges direkte ind i HTML'en (`inlineStylesheets: 'always'`), så der er ingen ekstra forespørgsler.
- **Bredde:** indhold, header og footer er højst 1200 px brede, og forhandlerkortene står to og to fra 768 px. Hvert kort fylder fem rækker i et fælles gitter (CSS subgrid), så titel, by, mærker, ydelser og "Sidst tjekket" står over for hinanden. På fuld bredde er alle kort lige høje. Tekstafsnit holdes på højst 70 tegn pr. linje, så de er nemme at læse.
- **Ingen webfonts.** Systemets egen skrift er hurtig og læsbar. Det er en stor del af grunden til 100 i Lighthouse.
- **Egen `sitemap.xml` i stedet for `@astrojs/sitemap`.** Så kan sider med `noindex` (under 2 forhandlere) udelades fra sitemap'et, og der er én afhængighed mindre.
- **GitHub Pages i en undermappe.** Uden eget domæne ligger siden på `kimhoyberg.github.io/campingforhandler/`. Alle sider skriver interne links fra roden (`/maerke/kabe/`), og et lille trin efter buildet (i `astro.config.mjs`) sætter undermappen foran. Det er valgt frem for at ændre hvert eneste link i koden. Canonical, JSON-LD og sitemap bygger den fulde adresse med `abs()`. Undermappe og adresse styres af `BASE_PATH` og `SITE_ORIGIN`, som workflowen sætter.
- **`trailingSlash: 'always'`** og `build.format: 'directory'`, så adresserne ser ud som `/forhandler/le-camping/` på både Netlify og Cloudflare Pages.
- **Lidt JavaScript:** filteret på forsiden, hamburgermenuen, "Åbent nu", kortet, sortering af priser og sammenligning. Ingen eksterne biblioteker. Uden JavaScript vises alle forhandlere og alle menulinks som almindelige links.
- **Hamburgermenu på mobil** (under 768 px). Den åbner i fuld skærm med punkter på 60 px højde, lukkes med samme knap eller Escape, og siden bag den kan ikke scrolles imens. Scriptet ligger inline lige efter menuen, så menuen ikke blinker frem, før den skjules.
- **Filteret husker valget i adressen** (`?maerke=kabe&region=sjaelland`), så et filtreret link kan deles.
- **Farveroller:** creme (#f7f4ee) er baggrund, hvid er kort og felter, og grøn bruges kun til det, man kan klikke på (links, knapper, ikoner og hover). Alle mærkater har samme stil: gennemsigtig baggrund, tynd varm kant og mørk tekst.
- **Kun lyst tema.** Siden er altid lys, også når telefonen står på mørk tilstand. Det giver ét roligt udtryk, og kontrasten følger WCAG AA.

## Datamodel

- **Ekstra felt: `aabningstiderVaerksted`.** Flere forhandlere har andre tider på værkstedet end i butikken (fx Camping Parken, Bijé, SK Caravan). Det er netop den slags oplysninger, siden skal hjælpe med, så det fik sit eget felt med samme form som `aabningstider`. Det er `null`, når tiderne ikke er oplyst separat.
- **Åbningstider pr. dag** som `"10:00-17:00"`, `"lukket"` eller `null` (ukendt). Delte dage skrives `"09:00-12:00, 14:00-17:00"`. Sæsonændringer står i `note`.
- **`null` betyder "ikke fundet"** for alle felter, også ja/nej-felter og mærkelister. `false` bruges kun, når en kilde siger nej (fx at der ikke er opbevaring, eller at forhandleren ikke er på DCU's liste). En tom liste `[]` betyder, at vi har set forhandlerens mærkeoversigt, og at der ikke var nogen af den type.
- **Tre slags kilder:** `web` (standard, kræver URL), `forhandler` (bekræftet af forhandleren selv på mail eller telefon) og `redaktion` (kendt af redaktionen). De to sidste har `url: null` og vises som tekst på forhandlersiden. Det gør det muligt at skrive "Nej" til ting, som en hjemmeside aldrig nævner, fx at Viborg Caravan Center ikke sælger autocampere.
- **Én fil pr. butik, også når det er samme firma.** Siden søger på sted, så Struer Caravan har sin egen side, selv om butikken hører under Viborg Caravan Center og har samme CVR. Feltet `sammeFirma` (liste med slugs) kobler afdelingerne sammen, og forhandlersiden viser "Samme firma som …". Datatjekket kræver, at koblingen går begge veje.
- **`brancheforening` er en liste**, fordi flere forhandlere er medlem af mere end én (Camping Parken: Camping Outdoor Danmark, DCU og Autobranchen Danmark).
- **`ydelser` bruger et fast ordforråd** i `src/data/ydelser.json`, så de kan filtreres og vises ens. Valideringen afviser ukendte ydelser.
- **Mærker gemmes med navn** (fx `"Niesmann+Bischoff"`) i forhandlerfilerne og slås op i `maerker.json`. Valideringen tjekker, at mærket findes.
- **`maerker.json` har to ekstra felter:** `type` (campingvogne, autocampere osv.) og `tip` – de 2–3 sætninger unik tekst, som står øverst på mærkesiden.
- **Regionsnavne** følger de fem danske regioner. "Jylland" findes ikke som side. Det ville kræve en ekstra region, der overlapper de andre.

## Dataindsamling

- **Netværket i arbejdsmiljøet var låst.** Der blev oprettet et miljø, hvor forhandlernes sider, producenternes forhandlersøgninger, DBA, Bilbasen, DCU og Nominatim måtte hentes.
- **DAWA er lukket** (svarer 410). Koordinater er hentet fra OpenStreetMap Nominatim i stedet.
- **CVR:** virk.dk blokerer automatiske opslag, og cvrapi.dk's gratis kvote var brugt op. CVR-numre er kun angivet, når de stod hos forhandleren selv, på DBA eller i et søgeresultat fra Proff/De Gule Sider. Er der to mulige numre, er feltet `null`.
- **Producenternes standardtider er ikke brugt.** Knaus Tabbert og Weinsberg viser de samme tider for alle forhandlere. Det er en skabelon.
- **DCU-testcenter** er tjekket mod DCU's egen liste, ikke kun forhandlernes udsagn.
- **Åbningstider med sæson** gemmes for den aktuelle periode (november 2026), og den anden periode står i noten.
- **Beskrivelser** er skrevet fra bunden ud fra fakta. Der er ikke kopieret tekst, billeder eller logoer.

## Løbende vedligehold

- **En planlagt Claude-opgave retter fundene.** Hver mandag kl. 7.37 (efter GitHub-workflowen kl. ca. 5.17) læser en planlagt opgave i Claude de åbne Kildetjek-issues, tjekker hver ændring på forhandlerens egen side, retter filerne, pusher til main og lukker issuet. Den gennemgår også de 3 forhandlere, der længst ikke er tjekket. Det, den ikke kan afgøre sikkert, bliver stående i issuet.
- **Sikkerhedsnet uden AI:** når kildetjekket finder ændrede tider, mærker eller ydelser, skriver det forhandleren i `src/data/aendringer.json`. Siden viser så "kan være ændret – tjek hjemmesiden" ved det felt og på kortet, og de gamle tider sendes ikke til Google (JSON-LD). Markeringen forsvinder af sig selv, når forhandlerens `sidstTjekket` er nyere end ændringen. Så viser siden aldrig forkerte tider uden advarsel, heller ikke hvis den planlagte opgave ikke kører.
- **Kildetjekket foreslår, det retter ikke.** Kun DCU-feltet rettes automatisk, fordi DCU's liste er entydig. Det sker kun, hvis listen kunne læses og indeholder mindst 8 centre, så en ændret DCU-side ikke kan nulstille alle forhandlere. Alt andet bliver til et issue, som et menneske tager stilling til. Ellers ville der blive skrevet gæt ind.
- **Kun stabile ting sammenlignes:** om siden kan hentes, linjer med åbningstider, hvilke mærker en mærkeside nævner (som hele ord), og hvilke ydelser en værkstedsside nævner. Lagerlister og nyheder skifter hver uge og ville give falske alarmer.
- **Dynamiske bannere ignoreres:** linjer som "I dag: 10–17" eller "Vi har lukket – på gensyn torsdag" skifter efter klokken og tælles ikke som ændrede åbningstider.
- **En død side meldes kun én gang**, når den går fra at virke til ikke at virke. Proff og De Gule Sider afviser robotter og bliver derfor stående som "kan ikke hentes".
- **Gamle oplysninger:** forhandlere, der ikke er tjekket i 180 dage, får teksten "kan være forældet" på kortet og en advarsel på forhandlersiden.

## Indhold og SEO

- **Tynde sider:** oversigter med kun 1 forhandler får `<meta name="robots" content="noindex, follow">` og er udeladt af sitemap'et. De findes stadig, så interne links virker.
- **Mærke + region-sider** laves kun ved mindst 2 forhandlere. Antallet følger data automatisk (27 i november 2026).
- **Forhandlersider linker til mærke + region-siden**, når den findes, ellers til mærkesiden.
- **Titler** får kun "| Campingforhandler.dk" på, når titlen er kort, så de vigtige ord ikke bliver skåret af i Google.
- **Servicesider:** værksted, DCU-testcenter, gastest, fugttest, forsikringsskader, mover, udlejning, brugte vogne, opbevaring og autocampere. Servicen "mover" har adressen `/service/mover/`.
- **Rutevejledning** er et almindeligt Google Maps-link. `/kort/` er vores egen tegning (omrids fra Natural Earth, som er fri at bruge), så der hentes intet fra tredjepart.
- **JSON-LD-typen er `AutomotiveBusiness`.** CVR vises som `vatID` (DK + nummer).
- **Open Graph-billede** (`public/og.png`) er lavet til siden og er ens for alle sider.

## Jura og åbenhed

- **Ingen påstand om uafhængighed.** Siden siger i stedet, hvad der er fakta: den drives af OffMode, forhandlerne betaler ikke for at være med, der er ingen reklamer, og listen er alfabetisk. Ingen karakterer eller anmeldelser – kun fakta med kilde.
- **Privatliv** (`/privatliv/`): ingen cookies eller statistik. Nogle forhandleroplysninger er persondata (e-mails med navn, enkeltmandsvirksomheder). De vises på grundlag af legitim interesse, og siden forklarer, hvor de kommer fra, og hvordan man får dem rettet eller fjernet (GDPR artikel 14). Vi viser kun den e-mail, forhandleren selv bruger som kontaktadresse.
- **OpenStreetMap:** koordinaterne kræver kreditering efter ODbL, så "© OpenStreetMap-bidragydere" står i footeren og på `/om/`. 41 punkter er et lille udtræk, så kravet om at dele data videre gælder ikke.
- **Oversigter som tip, ikke kilde:** Campingunivers og producenternes lister bruges kun til at finde forhandlere. Fakta tjekkes hos forhandleren selv. Det holder os fri af databaseretten (ophavsretslovens § 71).
- **robots.txt respekteres:** kildetjekket henter ikke sider, som sitets robots.txt forbyder, og melder det én gang. Fendts forhandlerliste er derfor ikke længere med i det ugentlige tjek.
- **Undgå uden juridisk overvejelse:** anmeldelser, betalt synlighed uden tydelig mærkning og vurderinger som "bedste" eller "dyr".

## Pladsholdere, der skal udfyldes

- **`SITE.rettelserEmail`** i `src/config.ts` er `hey@kimhoyberg.com` indtil videre. Skift til `ret@campingforhandler.dk`, hvis der kommer mail på domænet.
- **Statistik:** `ANALYTICS.provider` i `src/config.ts` er `null`, så der indlæses intet. Sæt den til `'plausible'` eller `'umami'` for at slå den til. Begge er cookiefri, men så skal `/privatliv/` opdateres.

## Klikstatistik (december 2026)

- Forhandlersiderne tæller anonymt visninger og klik på Ring, Rute, Hjemmeside og E-mail. Tællerne ligger hos Abacus (gratis, ingen konto). Der er ingen cookies, og der gemmes kun et tal pr. forhandler og handling.
- Workflowen `Klikstatistik` henter tallene hver mandag og gemmer dem i `statistik/klik.json` og `statistik/README.md`. Når de ligger i repoet, mister vi ingen historik, hvis Abacus skulle lukke.
- Tællerne kan aflæses af alle, og i teorien kan de også pustes op. De er et pejlemærke, ikke et regnskab.
- Slås fra med `KLIK = null` i `src/config.ts`. Husk så også at rette /privatliv/.

## Åbent nu, priser, kort og sammenligning (22. december 2026)

- **Ferier er data, ikke noter.** Før stod "juleferie" kun som tekst, så tabellen, søndagsfilteret og Google fik de normale tider. Nu ligger de i `perioder` med datoer. Se README.
- **"Åbent nu" regnes ud i browseren** med dansk tid, fordi siden kun bygges en gang imellem. Mangler tiderne, eller er de usikre, står der "ring først".
- **Helligdage:** siden bruger kun de tider, forhandleren selv oplyser for helligdage. Juleaften, juledagene, nytårsaften, nytårsdag og grundlovsdag siger altid "ring først", medmindre der er oplyst en periode, eller der er lukket.
- **"Åbent lørdag/søndag" er den førstkommende weekend.** "Normalt åbent" findes som et særskilt valg. Gamle links med `?weekend=` virker stadig og svarer til "normalt åbent".
- **Kommer `til` ikke frem hos forhandleren, er den `null`,** og de normale tider sendes ikke til Google imens.
- **Priser** er kun fra værkstedernes egne prislister, med kilde og dato. Listen er alfabetisk, og den besøgende kan selv sortere. Ingen ord som "billigst" eller "bedst".
- **Kortet viser de tre nærmeste** ved et tryk, fordi flere punkter ligger oven i hinanden.
- **Sammenligning** (`/sammenlign/`) gemmer intet i browseren; valget ligger i linket. Siden er noindex.
- **"Bekræftet af forhandleren"** vises kun, når forhandleren har bekræftet hele siden, ikke en enkelt ting.
- **Astro 7** afløste Astro 5 på grund af kendte sikkerhedshuller. Teksten på alle sider blev sammenlignet før og efter og var ens. Kræver Node 22.23.4 eller nyere.
