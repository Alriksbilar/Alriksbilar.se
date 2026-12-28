// Bilar som läsaren får som förslag i Ägarbetyget innan de har en egen sida. Gör att alla stavar likadant, så att "modell y" och "Model Y" blir samma bil.
// Fylls på fritt. En bil här får ingen egen sida, det får bara de som ligger i bilar.mjs.
const M = {
  Alpine: "A290|A390", Audi: "A1|A3|A4|A5|A6|A6 e-tron|A7|A8|e-tron|e-tron GT|Q2|Q3|Q4 e-tron|Q5|Q6 e-tron|Q7|Q8|Q8 e-tron|TT",
  BMW: "1-serie|2-serie|3-serie|4-serie|5-serie|7-serie|i3|i4|i5|i7|iX|iX1|iX2|iX3|X1|X2|X3|X4|X5|Z4", BYD: "Atto 2|Atto 3|Dolphin|Dolphin Surf|Han|Seal|Seal U|Sealion 7|Tang",
  "Citroën": "Berlingo|C1|C3|C3 Aircross|C4|C4 Cactus|C5|C5 Aircross|ë-C3|ë-C4", Cupra: "Ateca|Born|Formentor|Leon|Tavascan|Terramar", Dacia: "Duster|Jogger|Logan|Sandero|Spring|Bigster", DS: "DS 3|DS 4|DS 7",
  Fiat: "500|500e|600e|Panda|Punto|Tipo", Ford: "B-Max|C-Max|Capri|EcoSport|Explorer|Fiesta|Focus|Galaxy|Ka|Kuga|Mondeo|Mustang|Mustang Mach-E|Puma|S-Max",
  Honda: "Accord|Civic|CR-V|e|e:Ny1|HR-V|Jazz|ZR-V", Hongqi: "E-HS9", Hyundai: "Bayon|i10|i20|i30|i40|Inster|Ioniq|Ioniq 5|Ioniq 6|Ioniq 9|Kona|Kona Electric|Santa Fe|Tucson|ix35", Jaguar: "E-Pace|F-Pace|I-Pace|XE|XF", Jeep: "Avenger|Compass|Renegade|Wrangler",
  Kia: "Ceed|EV3|EV4|EV5|EV6|EV9|e-Niro|Niro|Optima|Picanto|Rio|Sorento|Soul|Sportage|Stonic|Venga|XCeed", "Land Rover": "Defender|Discovery|Discovery Sport|Range Rover|Range Rover Evoque|Range Rover Sport|Range Rover Velar", Lexus: "CT 200h|ES|IS|LBX|LS|NX|RX|RZ|UX", Lynk: "01|02",
  Mazda: "2|3|5|6|6e|CX-3|CX-30|CX-5|CX-60|CX-80|MX-30|MX-5", Mercedes: "A-klass|B-klass|C-klass|CLA|E-klass|EQA|EQB|EQC|EQE|EQS|EQV|GLA|GLB|GLC|GLE|S-klass|V-klass", MG: "EHS|HS|Marvel R|MG3|MG4|MG5|S5|S6", Mini: "Aceman|Clubman|Cooper|Cooper SE|Countryman",
  Mitsubishi: "ASX|Eclipse Cross|Outlander|Space Star", Nio: "EL6|EL7|ES8|ET5|ET7", Nissan: "Ariya|Juke|Micra|Note|Qashqai|X-Trail", Opel: "Astra|Corsa|Corsa-e|Crossland|Frontera|Grandland|Insignia|Meriva|Mokka|Mokka-e|Zafira",
  Peugeot: "108|2008|206|207|208|3008|307|308|408|5008|508|e-2008|e-208|e-3008|e-308|Rifter", Polestar: "1|2|3|4|5", Porsche: "911|Boxster|Cayenne|Cayman|Macan|Panamera|Taycan", Renault: "4|5|Captur|Clio|Kadjar|Kangoo|Megane|Megane E-Tech|Scenic|Scenic E-Tech|Twingo",
  Saab: "9-3|9-5|900|9000", Seat: "Alhambra|Arona|Ateca|Ibiza|Leon|Mii|Mii Electric|Tarraco", Skoda: "Citigo|Citigo e iV|Elroq|Enyaq|Fabia|Kamiq|Karoq|Kodiaq|Octavia|Rapid|Roomster|Scala|Superb|Yeti", Smart: "#1|#3|Fortwo", Subaru: "Crosstrek|Forester|Impreza|Legacy|Levorg|Outback|Solterra|XV", Suzuki: "Baleno|e Vitara|Ignis|Jimny|S-Cross|Swace|Swift|SX4|Vitara",
  Tesla: "Model 3|Model S|Model X|Model Y", Toyota: "Auris|Avensis|Aygo|Aygo X|bZ4X|C-HR|Camry|Corolla|Corolla Cross|GR86|Highlander|Hilux|Land Cruiser|Prius|Proace City|RAV4|Urban Cruiser|Verso|Yaris|Yaris Cross",
  Volvo: "240|740|850|940|945|C30|C40|C70|EC40|ES90|EX30|EX40|EX60|EX90|S40|S60|S80|S90|V40|V50|V60|V70|V90|XC40|XC40 Recharge|XC60|XC70|XC90", VW: "Arteon|Beetle|Caddy|e-Golf|e-up|Golf|ID. Buzz|ID.3|ID.4|ID.5|ID.7|Multivan|Passat|Polo|Sharan|T-Cross|T-Roc|Taigo|Tiguan|Touareg|Touran|Up", XPeng: "G6|G9|P7", Zeekr: "001|7X|X"
};
M["Lynk & Co"] = M.Lynk; delete M.Lynk;
export const MODELLER = Object.entries(M).sort(([a], [b]) => a.localeCompare(b, "sv")).flatMap(([marke, l]) => l.split("|").map(modell => ({ marke, modell })));
// Jämför bilnamn utan att bry sig om mellanslag, punkter, accenter, "Volkswagen" eller "modell". Samma funktion finns i js/agarbetyg.js.
export const lika = s => String(s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/volkswagen/g, "vw").replace(/mercedes[- ]benz/g, "mercedes").replace(/modell\b/g, "model").replace(/[^a-z0-9+#]/g, "");
const REG = new Map(MODELLER.map(m => [lika(m.marke + m.modell), m]));
export const kanon = (marke, modell) => REG.get(lika(marke + " " + modell)) || (lika(modell).startsWith(lika(marke)) ? REG.get(lika(modell)) : null) || null;
