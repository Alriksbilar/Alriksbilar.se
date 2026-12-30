# alriksbilar.se

Hemsidan för YouTube-kanalen Alriks Bilar.

- `index.html` – själva sajten
- `nyheter.json` – dagens bilnyheter (Bilnytt-spalten)
- `podd.json` – senaste avsnitten av Varför? – Därför!
- `videos.json` – reservlista med filmer (den riktiga listan hämtas från YouTube via `/api/videos`)
- `netlify/functions/videos.mjs` – hämtar senaste filmerna från YouTube
- `img/` – bilder och loggor

## Kontaktformulär

Formuläret "kontakt" hanteras av Netlify Forms. Notiser skickas till alrik.soderlind@icloud.com.

## Nyhetsbrev

Anmälningar går till MailerLite (gruppen "Alriks Bilbrev") via /api/prenumerera. Kräver miljövariabeln MAILERLITE_TOKEN i Netlify. Reservkopia sparas i Netlify Forms ("nyhetsbrev").

## Topplistor och spellistor

/api/topplistor läser kanalen via YouTube Data API (miljövariabeln YOUTUBE_API_KEY). Funktionen kanal-dagligen sparar visningssiffror varje natt för veckans och månadens mest sedda.

## Krediter hos Netlify

Varje publicering kostar krediter. Därför läses `nyheter.json`, `podd.json` och `poll.json` direkt från GitHub via `/api/innehall/<fil>`, och `netlify.toml` hoppar över publicering när bara de filerna (eller README) ändrats. Samla design- och kodändringar i färre publiceringar.

## Artiklar

Nya artiklar läggs in i `artiklar.json` (slug, rubrik, ingress, datum, kategori, bild). Då får de automatiskt ett kort på /artiklar/, en knapp i kategorifiltret (länkbar som /artiklar/?kategori=Trippeltest) och visas under "Läs också" i andra artiklar (`js/relaterat.js`). Ange gärna `marken` (t.ex. ["Volvo","Polestar"]) och `amnen` (t.ex. ["elbil","SUV","Kina"]) för varje artikel – rutan visar då de mest närliggande först: samma märke ger 3 poäng, samma ämne 1, samma kategori 1, lika poäng ger nyast först. Saknas `marken` letas kända märken upp i rubrik och ingress. Ny artikelsida behöver `<div class="relaterat" id="relaterat"></div>` efter `.slut` och `<script src="/js/relaterat.js" defer></script>`.

## Google (SEO)

Efter att en ny artikel lagts in i `artiklar.json`: kör `python3 verktyg/seo.py`. Skriptet uppdaterar `sitemap.xml` och den strukturerade datan (JSON-LD) för artikel, film och brödsmulor på alla sidor. Valfria fält i `artiklar.json`: `uppdaterad` (datum då artikeln ändrats) och `filmdatum` (filmens publiceringsdatum på YouTube, annars används `datum`).


## Gästkrönikan Wahlins vinkel

Karl "Kalle" Wahlins krönikor har egen layout i `css/wahlin.css` (vinjett, porträtt med nummer 7, faktaruta). Mall: `artiklar/bilen-overvakar-oss/`. Ingen KVD-märkning. Sätt `"kategori": "Krönika"` och `"skribent": "Karl Wahlin"` i `artiklar.json`, så anges han som författare för Google.

## Tidsstyrd publicering

En artikel kan läggas in i förväg med fältet `"publiceras": "2026-12-10 07:00"` i `artiklar.json` (svensk tid, format `ÅÅÅÅ-MM-DD TT:MM`). Sätt `datum` till samma dag. Tills tiden passerat syns artikeln inte någonstans på sajten: vid varje publicering kör Netlify först `node verktyg/publicering.mjs`, som i byggkopian tar bort posten ur `artiklar.json`, tar bort mappen `artiklar/<slug>/` och bygger om sitemap och strukturerad data med `verktyg/seo.py`. I GitHub ligger allt kvar. Ett ogiltigt datum gör att artikeln döljs (säkrast). Artiklar utan `publiceras` syns direkt som förut. Testa: `node verktyg/publicering.mjs --test`.

**Klockan** ligger hos Netlify (`netlify/functions/publiceringsklocka.mjs`) och tittar var tionde minut, första gången två minuter över hel timme. Den kräver miljövariabeln `NETLIFY_BUILD_HOOK` i Netlify (adressen till build hooken, hemlig). Läget syns på `/api/klocka`. Samma artikel startas högst tre gånger, med minst 20 minuter emellan.

**Reserv:** GitHubs egen klocka går ofta timmar för sent (29 dec 2026: två körningar på en dag). GitHub Actions (`.github/workflows/tidsstyrd-publicering.yml`) körs varje halvtimme (:04 och :34) och startar en ny publicering via Netlifys build hook bara när en artikel har passerat sin tid men ännu inte finns på alriksbilar.se – så kostar det inga krediter de andra halvtimmarna. Hooken ligger som hemligheten `NETLIFY_BUILD_HOOK` i GitHub (Settings → Secrets and variables → Actions). GitHubs schemalagda körningar kan bli några minuter sena, så räkna med att artikeln syns inom ungefär en halvtimme efter utsatt tid. Manuell körning: Actions → Tidsstyrd publicering → Run workflow. Publiceringar från build hooken körs alltid (`verktyg/hoppa-over.sh`).
## Veckans nya bil

Rutan "Veckans nya bil" på startsidan läser `veckansbil.json` via `/api/innehall/veckansbil` – uppdateras utan ny publicering hos Netlify (filen är undantagen i `netlify.toml`). Rutan syns bara när `"publicerad": true`. Fält: vecka, datum, marke, modell, rubrik, ingress, text (stycken separerade med tom rad), fakta [{etikett, varde}], vadBetyder, alriksRad, bild (officiell pressbild-URL eller /img/...), bildkalla, extraBilder [{src, alt}] (visas bara i artikeln, inte i startsidans ruta), artikel (valfri länk till en artikelsida, t.ex. /artiklar/honda-alpha-indien/, ger knappen "Läs hela artikeln"), kallor [{namn, url}], tidigare [{vecka, datum, marke, modell, rubrik}]. Med `artikel` angiven blir rutan en puff: stor bild + rubrik, ingress, "Vad betyder det?" och knapp, faktaband under (bäst med 5 eller 10 fakta), och bara första meningen av alriksRad som citat med länk till `#kommentar` i artikeln (ge rubriken Alriks kommentar id="kommentar"). Utan `artikel` visas även brödtext och källor. Utkastet tas fram av den schemalagda uppgiften på onsdagar och publiceras först när Alrik godkänt.

## Veckans roligaste

Rutan "Veckans roligaste" på startsidan läser `roligast.json` via `/api/innehall/roligast` – uppdateras utan ny publicering. Syns bara när `"publicerad": true`. Fält: datum, rubrik, text, bild (egen animation, webp 800×450, länkas via raw.githubusercontent.com så att ingen publicering behövs), bildtext, kalla {namn, url}.

## Reklamfilm för onsdagsbrevet

`verktyg/bilbrevsfilm/`: kopiera mappen till en arbetsmapp, byt innehållet i `film.html` och bilderna (veckansbil.jpg, film.jpg), kör `python3 gor_film.py test`, granska `ark.jpg`, kör sedan `python3 gor_film.py film`. Kräver Playwright, Chrome, ffmpeg och numpy.

## Förrendering (Google och länkförhandsvisningar)

Vid varje publicering kör Netlify `node verktyg/forrendera.mjs` (build command i `netlify.toml`). Skriptet skriver in senaste filmen, filmrutnätet, artiklarna (med datum), Bilnytt, Veckans fråga, podden och Veckans nya bil direkt i `index.html`, och alla artikelkort med datum i `artiklar/index.html`. Då ser sökmotorer och delningsförhandsvisningar innehållet utan att köra JavaScript. JavaScriptet ersätter sedan med färskt innehåll som förut. Skriptet stoppar aldrig en publicering. Testa lokalt: `node verktyg/forrendera.mjs --test` (skriver till /tmp/forrendera).

## Leasingpuffen på startsidan

Puffen i Bilnytt-rutan visar "Veckans leasingfynd": bilen i `leasing.json` med lägst månadshyra per 100 000 kr i nypris (hyra / bilpris × 100 000, samma mått som på /privatleasing/). Bilar utan `bilpris` räknas inte. Under 1 000 kr får den tillägget "under Alriks tumregel". Listan på /privatleasing/ sorteras fortfarande på verklig månadskostnad.

## Plånboken (bilekonomi)

Avdelningen /planboken/ samlar allt om bilens ekonomi: verktygen (/bilkostnad/, /privatleasing/), ekonomifilmerna och alla artiklar med fältet `"avdelning": "Plånboken"` i `artiklar.json`. Sådana artiklar får automatiskt en gul Plånboken-etikett ovanför rubriken och rutan "Mer från Plånboken" före "Läs också" (`js/planboken.js`, laddas av `js/relaterat.js`). Ny ekonomiartikel: lägg bara till fältet.

`planboken.json` läses via `/api/innehall/planboken` – ändringar syns utan ny publicering:
- `huvudsponsor`: `null` = ingen sponsor (då visas en diskret partnerplats). Annars t.ex. `{"id":"vorto","namn":"Vorto","url":"https://…","rad":"…","kod":"…","kodtext":"…","logga":"/img/sponsorer/vorto.png"}` – visas som "Plånboken presenteras av" överst och i ekonomiartiklarna, alltid märkt Annons.
- `amnesrutor`: sponsorer för vissa ämnen, samma fält plus `"amnen": ["bilservice", …]`. Visas i artiklar vars `amnen` matchar, före huvudsponsorn.
- `spellista`: länk till YouTube-spellistan Plånboken.
- `filmer`: `[{id, titel, artikel}]` – med `artikel` går kortet till artikeln på sajten, annars till YouTube.

Sponsorlänkar går via `/api/klick?till=<id>` (`netlify/functions/klick.mjs`): klicket räknas per sponsor och månad i Netlify Blobs (butiken "klick") och besökaren skickas vidare. Bara sponsorer som finns i `planboken.json` går att länka till. Statistik: `/api/klick?visa=1&nyckel=<KLICK_NYCKEL>` – lägg in miljövariabeln KLICK_NYCKEL (valfritt lösenord) i Netlify först.

## Rörliga skyltar i artiklar

`js/animskyltar.js` ritar samma animerade grafik som i filmerna: räckvidd, laddning, kostnad och laddkurva. Lägg in skriptet före `relaterat.js` och använd `<figure class="anim" data-anim='{…}'><img src="…stillbild.jpg" alt="…"></figure>`. Bilden visas utan JavaScript och läses av Google, så alt-texten ska innehålla siffrorna. Fält: `typ` (rackvidd, laddning, kostnad, laddkurva), `rubrik` [vit, gul], `bilar` [[märke, modell], …] i bokstavsordning, `varden` (en siffra per bil: mil, mil eller kr/mån), `fot`. Laddning: `minuter`. Kostnad: `manader`, `etikett`. Laddkurva: `punkter` [[procent, kW], …] per bil, `topp` och `ihop:1` för hopskriven rubrik. 2–4 bilar. Exempel: artiklar/trippeltest-volvo-ex60-polestar-4-tesla-model-y/.

## Sökrutan

`js/sok.js` lägger ett förstoringsglas i huvudet på alla sidor och söker i artiklar (rubrik, märken, ämnen, ingress, brödtext), kanalens alla filmer och sajtens sidor. Länkbar: `/?sok=volvo`. Brödtexten kommer från `sokindex.json`, som `verktyg/sokindex.mjs` bygger vid varje publicering, efter att artiklar som väntar på sin tid tagits bort – nya artiklar kommer alltså med automatiskt. Filmerna kommer från `/api/sok` (samma sparade lista som topplistorna). Ny artikelsida behöver `<script src="/js/sok.js" defer></script>` före `</head>`. Nya fasta sidor läggs till i listan `SIDOR` i `js/sok.js`.

## Ägarbetyget (/agarbetyg/)

Ägare sätter betyg på sina bilar. Sidan: `agarbetyg/index.html`, `js/agarbetyg.js`, `css/agarbetyg.css`. API: `netlify/functions/agarbetyg.mjs`. Kontroller och statistik: `netlify/lib/agarbetyg.mjs`. Varje bil har en egen sida, `/agarbetyg/<id>/`, som byggs av `verktyg/agarsidor.mjs` vid publicering. Den som vill få mejl när bilen är testad hamnar i MailerLite-gruppen `Testmejl <bil>` (via `prenumerera.mjs`), skilt från svaret. Ägarnas egna ord visas först när de godkänts på adminsidan. **Ny bil:** lägg ett block i `netlify/lib/bilar.mjs` och publicera. Ändra då också raden om "de här tre bilarna" och begagnattestet i `agarbetyg/index.html`. Varje generation har `fran` och `till`, och årsmodellen (obligatorisk) avgör vilken generation ett svar hör till. Generationer slås aldrig ihop i statistiken. Ändra aldrig ett id som fått svar. Sökfältet föreslår dessutom kända modeller ur `netlify/lib/modeller.mjs`, så att alla stavar likadant. De får ingen egen sida. Svar under "Min bil saknas" räknas in automatiskt om bilens `alias` stämmer. Gränserna (10 svar för snitt, 30 för procent, 5 områden för Kalle Anka-betyg) står i samma fil.

Svaren ligger i Netlify Blobs (förrådet `agarbetyg`), aldrig i det här publika förrådet. En nattlig körning raderar fuskskyddets koder och gör en säkerhetskopia i veckan. Alriks dashboard med sök, filter, jämförelser, godkännande av citat, Excel-nedladdning av urvalet och knappen "Säkerhetskopia – alla svar" (alla svar oavsett filter, tas den 2:a varje månad): `/agarbetyg/admin/` (`js/agarbetyg-admin.js`, `css/agarbetyg-admin.css`), som kräver miljövariabeln `AGARBETYG_NYCKEL` (minst 12 tecken) i Netlify. Testa: `node verktyg/test-agarbetyg.mjs`.
