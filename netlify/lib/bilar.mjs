// Bilarna i Ägarbetyget (/agarbetyg/). NY BIL = ett nytt block här, i bokstavsordning på märke. Inget annat behöver ändras.
// id: ändra ALDRIG ett id (modell, gen) som har fått svar – svaren är sparade under det.
// marke: märket, används i sorteringen.
// drivmedel: ett eller flera ur DRIVMEDEL. Finns det flera får ägaren välja, och resultatet delas upp. 
// version: det som ägaren märker till vardags och känner igen utan att leta: batteri, räckvidd, motor eller drivning ("Long Range AWD", "T5").
//   info: en ledtråd för den som inte vet (år, hästkrafter eller räckvidd som ny enligt WLTP). Högst sex per generation. Ta bara med det som ändrar räckvidd, förbrukning, prestanda eller pris. Utrustning (DL, R-Design) skriver
//   ägaren själv i fritext ("exakt"). Kan utelämnas. Två likadana bilar i olika versioner blandas aldrig i räckvidd, förbrukning och pris.
// fran, till: årsmodellerna som kan höra till generationen. Lägg på ett år åt varje håll vid skiften, så att ingen stängs ute. Passar bara en generation väljs den
//   automatiskt, annars får ägaren välja. Betyg från olika generationer slås ALDRIG ihop. till utelämnas om bilen fortfarande säljs.
// batterihyra: true visar frågan om batteriet är köpt eller hyrt.
// alias: hur folk skriver bilen i "Min bil saknas". De svaren räknas in automatiskt när bilen läggs till här.
export const BILAR = [
  { id: "mg-zs-ev", namn: "MG ZS EV", marke: "MG", drivmedel: ["El"], alias: ["mg zs ev", "mg zs electric", "mg zs el"],
    gen: [
      { id: "g1", namn: "Första versionen", fran: 2019, till: 2022, info: "Till och med ungefär 2021", version: [{ namn: "44,5 kWh" }] },
      { id: "g1f", namn: "Efter ansiktslyftet", fran: 2021, info: "Från ungefär 2022, ny front", version: [{ namn: "51 kWh (Standard Range)", info: "Upp till 32 mil som ny" }, { namn: "Drygt 70 kWh (Long Range)", info: "Upp till 44 mil som ny" }] }
    ] },
  { id: "nissan-leaf", namn: "Nissan Leaf", marke: "Nissan", drivmedel: ["El"], alias: ["nissan leaf", "nissan leaf e+"],
    gen: [
      { id: "g1", namn: "Första generationen", fran: 2010, till: 2018, info: "Ungefär 2011–2017", version: [{ namn: "24 kWh", info: "Enda batteriet till och med 2015" }, { namn: "30 kWh", info: "Kom 2016" }] },
      { id: "g2", namn: "Andra generationen", fran: 2017, till: 2026, info: "Ungefär 2018–2024", version: [{ namn: "40 kWh (senare kallat 39)", info: "150 hästkrafter" }, { namn: "62 kWh (senare kallat 59)", info: "Heter e+, 217 hästkrafter" }] },
      { id: "g3", namn: "Tredje generationen", fran: 2025, info: "Från 2026, suvliknande", version: [{ namn: "52 kWh", info: "Upp till 44 mil som ny" }, { namn: "75 kWh", info: "Upp till 62 mil som ny" }] }
    ] },
  { id: "renault-zoe", namn: "Renault Zoe", marke: "Renault", drivmedel: ["El"], batterihyra: true, alias: ["renault zoe", "renault zoe e-tech"],
    gen: [
      { id: "g1", namn: "Före ansiktslyftet", fran: 2012, till: 2020, info: "Ungefär 2013–2019", version: [{ namn: "22 kWh", info: "Enda batteriet till hösten 2016" }, { namn: "41 kWh", info: "Kom hösten 2016, kallas Z.E. 40" }] },
      { id: "g1f", namn: "Efter ansiktslyftet", fran: 2019, info: "Från slutet av 2019", version: [{ namn: "52 kWh" }] }
    ] }
];

// Områdena som betygsätts 0–5. el: "ja" = bara elbil, "nej" = bara övriga.
export const OMRADEN = [
  { id: "rackvidd", namn: "Räckvidd", info: "Räcker den i vardagen, även i januari?", el: "ja" },
  { id: "laddhemma", namn: "Laddning hemma", info: "Enkelt, snabbt nog och billigt?", el: "ja" },
  { id: "laddresa", namn: "Laddning på resa", info: "Fart, kontakt och köer längs vägen", el: "ja" },
  { id: "forbrukning", namn: "Bränsleförbrukning", info: "", el: "nej" },
  { id: "design", namn: "Design", info: "Vänder du dig fortfarande om när du har parkerat?" },
  { id: "korgladje", namn: "Körglädje", info: "Lust, styrning och kraft" },
  { id: "komfort", namn: "Komfort", info: "Fjädring, stolar och ljudnivå" },
  { id: "utrymme", namn: "Utrymme", info: "Baksäte och bagage" },
  { id: "kvalitet", namn: "Kvalitetskänsla", info: "Material, passform och knarr" },
  { id: "skarm", namn: "Skärm och app", info: "Går det att använda utan att svära?" },
  { id: "driftsakerhet", namn: "Driftsäkerhet", info: "Har den bara fungerat?" },
  { id: "verkstad", namn: "Verkstad och garanti", info: "Bemötande, väntetid och pris" },
  { id: "ekonomi", namn: "Totalekonomi", info: "Allt den kostar, även värdetappet" }
];
export const FEL = ["Inget alls", "Har lämnat mig stående", "Mjukvara och uppdateringar", "Skärm och elektronik", "App", "12-voltsbatteriet", "Elbilsbatteriet", "Laddning", "Motor och drivlina", "Förarstöd", "Värme och klimat", "Bromsar", "Chassi och fjädring", "Lack och rost", "Inredning"];
export const FEL_EL = ["Elbilsbatteriet", "Laddning"]; // visas bara för elbil och laddhybrid
export const ANVANDNING = ["Pendling", "Andrabil och ärenden", "Familjens enda bil", "Långresor", "Jobbet"];
// Varför man valde bilen. omr = området som visar om det höll vad det lovade. bara: "el" eller "tjanst" begränsar vem som ser valet.
export const VARFOR = [
  { namn: "Design", omr: "design" }, { namn: "Kvalitetskänsla", omr: "kvalitet" }, { namn: "Körglädje", omr: "korgladje" },
  { namn: "Bra pris", omr: "ekonomi" }, { namn: "Låga driftkostnader", omr: "ekonomi" }, { namn: "Driftsäkerhet", omr: "driftsakerhet" },
  { namn: "Räckvidd", omr: "rackvidd", bara: "el" }, { namn: "Komfort", omr: "komfort" }, { namn: "Utrymme", omr: "utrymme" },
  { namn: "Säkerhet" }, { namn: "Teknik och skärm", omr: "skarm" }, { namn: "Miljön" }, { namn: "Nyfiken på elbil", bara: "el" },
  { namn: "Märket" }, { namn: "Lågt förmånsvärde", bara: "tjanst" }
];
// Hur ägaren har bilen. Frågas först, och resultatet delas upp på det.
export const INNEHAV = ["Köpt ny", "Köpt begagnad", "Privatleasing", "Tjänstebil"];
export const DRIVMEDEL = ["El", "Laddhybrid", "Hybrid", "Bensin", "Diesel", "Annat"];

// Fasta priser i kostnadskalkylen, samma som i Alriks biltester så att bilar går att jämföra över tid. Kronor per kWh och liter.
export const PRIS = { el: 3, Bensin: 17, Hybrid: 17, Diesel: 18 };

// Gränser. MIN_SNITT svar innan ett snitt visas, MIN_PROCENT innan procent visas.
export const MIN_SNITT = 10, MIN_PROCENT = 30;
// Kalle Anka-betyg: minst så här många områden betygsatta och ALLA 5 eller ALLA 0.
export const ANKA_MINST = 5;
