# CryptoCTF – kriptografijos CTF uždavinių platforma

- **Vieša svetainė:** [cryptoctf.dev](https://cryptoctf.dev)
- **GitHub:** [Marsi3tis/CryptoCTF](https://github.com/Marsi3tis/CryptoCTF)
- **Pradinis projekto planas:** [PROJECT_PLAN.md](docs/PROJECT_PLAN.md)
**Praktinis darbas:** PD2 – Informacijos pateikimo internete technologijos

## 1. Projekto aprašymas

**CryptoCTF** – internetinė mokomoji platforma, kurioje registruoti naudotojai sprendžia kriptografijos CTF (*Capture The Flag*) uždavinius. Naudotojas pateikia rastą atsakymą (*flag*), o serveris patikrina jo teisingumą ir skiria uždaviniui nustatytą taškų skaičių. Profilyje pateikiama surinktų taškų suma, išspręstų uždavinių istorija ir sprendimo statistika.

**Tiksliniai naudotojai:** studentai ir kiti asmenys, besidomintys kriptografija, kibernetiniu saugumu ir CTF uždaviniais.

### Pagrindiniai naudojimo scenarijai

1. **Uždavinio sprendimas:** naudotojas prisijungia, pasirenka uždavinį, pateikia atsakymą `CTF{atsakymas}` formatu ir gauna informaciją apie jo teisingumą. Už tą patį teisingai išspręstą uždavinį taškai skiriami tik vieną kartą.
2. **Uždavinių administravimas:** administratorius sukuria, peržiūri, redaguoja arba pašalina uždavinius. Šalinant prašoma patvirtinti veiksmą.
3. **Rezultatų peržiūra:** naudotojas peržiūri savo profilį, statistiką ir sprendimų istoriją, gali atsisiųsti CSV suvestinę arba ją atsispausdinti.

## 2. Planuotos ir įgyvendintos funkcijos

Pradinis planas išsaugotas atskirame [docs/PROJECT_PLAN.md](docs/PROJECT_PLAN.md) faile. Žemiau palyginti visi vienuolika pradinio plano funkcinių reikalavimų su dabartine realizacija.

| Pradiniame plane numatyta | Faktiškai įgyvendinta | Būsena |
| --- | --- | --- |
| Registracija, prisijungimas ir atsijungimas | Paskyros kūrimas, autentifikavimas ir sesijos sunaikinimas atsijungus. | Įgyvendinta |
| Naudotojų ir administratorių prieigos teisės | Du vaidmenys, serverio pusės autentifikavimas ir autorizavimas. | Įgyvendinta |
| Uždavinių katalogas ir detalių peržiūra | 15 pradinių uždavinių, šešios kategorijos, trys sunkumo lygiai. | Įgyvendinta |
| Paieška ir filtravimas pagal bent du kriterijus | Paieška pagal pavadinimą, filtrai pagal kategoriją ir sunkumą. | Įgyvendinta |
| Flag pateikimas ir tikrinimas serveryje | Atsakymų formato validavimas, SHA-256 maišų tikrinimas ir rezultato pranešimas. | Įgyvendinta |
| Vienkartinis taškų skyrimas | Unikali naudotojo ir uždavinio pora lentelėje `solves`; transakcija ir pakartotinio skyrimo testas. | Įgyvendinta |
| Profilis su taškais ir sprendimų sąrašu | Taškai, sprendimų istorija, progresas, bandymų statistika ir atsakymų tikslumas. | Įgyvendinta |
| Administratoriaus CRUD | Uždavinių kūrimas, peržiūra, redagavimas ir šalinimas su patvirtinimu. | Įgyvendinta |
| Spausdinti pritaikyta rezultatų suvestinė | Profilio spausdinimo stiliai ir spausdinimo funkcija. | Įgyvendinta |
| Temos pasirinkimo įsiminimas slapuku | Keturios spalvinės temos: žalia, mėlyna, violetinė ir raudona. | Įgyvendinta |
| Prisitaikantis dizainas | Bootstrap tinklelis ir individualūs CSS stiliai skirtingiems ekranams. | Įgyvendinta; galutinis patikrinimas likęs |

### 2.1. Papildomai įgyvendinta

Funkcijos ir techniniai sprendimai, kurie nebuvo atskirai numatyti pradiniame funkcijų sąraše:

- CSV rezultatų eksportas ir išspręstų uždavinių žymėjimas kataloge.
- Lietuvių ir anglų kalbos bei Base64 teksto režimas; pasirinkimas išsaugomas `localStorage`.
- Papildomas interaktyvus RAM žaidimas.
- Prisijungimo, registracijos ir flag pateikimo dažnio ribojimas.
- Pradinių atsakymų atskyrimas į privatų, Git ignoruojamą failą.
- Automatiniai integraciniai testai, apimantys administravimo teises, CRUD, CSRF ir užklausų ribojimą.
- Vietinėje versijoje aktyvuota Content Security Policy (CSP); produkcinį diegimą dar reikia patvirtinti.
- Azure hostingas, nuosavas domenas, HTTPS, vietinės automatinės DB atsarginės kopijos ir atnaujinimo iš GitHub skriptas.

### 2.2. Plano ir realizacijos skirtumai

Planavimo metu serverio technologija ir duomenų bazė dar nebuvo pasirinktos. Realizacijai pasirinkta Node.js, Express, EJS ir SQLite. Vietoje planuoto bendro `app/` aplanko serverio logika suskirstyta į `routes/`, `middleware/` ir `utils/`, o šablonai saugomi `views/`. Pradinio funkcijų sąrašo apimtis išlaikyta ir papildyta aukščiau išvardytomis funkcijomis. Galutinis naršyklių, prieinamumo ir HTML/CSS validavimo patikrinimas dar nėra patvirtintas.

## 3. Naudotojų vaidmenys

| Vaidmuo | Galimybės |
| --- | --- |
| Svečias | Atidaryti registracijos ir prisijungimo puslapius. |
| Naudotojas (`user`) | Prisijungti, peržiūrėti ir spręsti uždavinius, matyti savo profilį, eksportuoti rezultatus ir žaisti žaidimą. |
| Administratorius (`admin`) | Visos naudotojo galimybės ir uždavinių administravimas. |

Prieigos teisės tikrinamos serverio pusėje naudojant `requireAuth` ir `requireAdmin` funkcijas. Naujos paskyros pagal nutylėjimą turi paprasto naudotojo vaidmenį.

## 4. Duomenų bazė

Naudojama reliacinė **SQLite** duomenų bazė. Schema aprašyta `database/schema.sql`, o lentelės sukuriamos automatiškai inicijuojant duomenų bazę.

| Lentelė | Paskirtis |
| --- | --- |
| `users` | Naudotojų paskyros, unikalūs vardai, el. pašto adresai, slaptažodžių maišos, vaidmenys ir sukūrimo datos. |
| `categories` | Kriptografijos uždavinių kategorijos. |
| `challenges` | Uždavinių pavadinimai, aprašymai, kategorijos, sunkumas, taškai ir atsakymų maišos. |
| `submissions` | Naudotojų pateikimų istorija, atsakymo teisingumo požymis ir pateikimo laikas. Pateikto atsakymo tekstas nesaugomas. |
| `solves` | Unikalūs teisingi sprendimai, už juos skirti taškai ir išsprendimo laikas. |

### Lentelių ryšiai

```mermaid
erDiagram
    USERS ||--o{ SUBMISSIONS : pateikia
    USERS ||--o{ SOLVES : issprendzia
    CATEGORIES ||--o{ CHALLENGES : grupuoja
    CHALLENGES ||--o{ SUBMISSIONS : turi
    CHALLENGES ||--o{ SOLVES : turi
```

Lentelėje `solves` nustatytas unikalus apribojimas `UNIQUE (user_id, challenge_id)`. Atsakymo pateikimas ir teisingo sprendimo registravimas vykdomi transakcijoje. Bendras taškų skaičius apskaičiuojamas sumuojant `points_earned`, todėl vėlesnis uždavinio taškų pakeitimas nekeičia jau uždirbtų taškų.

Pagrindinė duomenų bazė saugoma `database/cryptoctf.sqlite`, o sesijos – atskirame `database/sessions.sqlite` faile. Testavimo režimu naudojama laikina duomenų bazė `:memory:`.

## 5. Technologijos ir priklausomybės

| Dalis | Technologija |
| --- | --- |
| Kliento dalis | HTML5, CSS3, JavaScript, Bootstrap 5.3.3 |
| Serverio aplinka | Node.js 22 (naudota 22.20.0) |
| Serverio karkasas | Express 5 |
| Šablonų variklis | EJS |
| Duomenų bazė | SQLite, `better-sqlite3` |
| Sesijos | `express-session`, `better-sqlite3-session-store` |
| Slaptažodžių maišymas | `argon2` (Argon2id) |
| CSRF apsauga | `csrf-sync` |
| Užklausų dažnio ribojimas | `express-rate-limit` |
| Aplinkos kintamieji | `dotenv` |
| Testavimas | Node.js `node:test` ir `node:assert/strict` |
| Versijų valdymas | Git ir GitHub |
| Hostingas | Microsoft Azure VM, Ubuntu 24.04 LTS, Nginx, systemd |
| HTTPS | Let's Encrypt sertifikatas, Certbot |

Tikslios Node.js bibliotekų versijos fiksuojamos `package-lock.json`. Priklausomybėms įdiegti naudojama `npm ci` komanda.

## 6. Projekto struktūra

```text
CryptoCTF/
├── database/
│   ├── db.js                 # Duomenų bazės inicijavimas
│   ├── schema.sql            # Lentelės ir apribojimai
│   ├── challenge-data.js      # Pradinių uždavinių duomenys
│   └── seed.js               # Pradinio katalogo užpildymas
├── docs/
│   └── PROJECT_PLAN.md       # Pradinis projekto planas
├── middleware/               # Autentifikavimas, autorizavimas, ribojimai
├── public/
│   ├── css/                  # Svetainės stiliai
│   ├── js/                   # Kliento pusės JavaScript
│   └── images/               # Paveikslėliai
├── routes/                   # Express maršrutai
├── scripts/                  # Administravimo pagalbiniai skriptai
├── tests/                    # Automatiniai testai
├── utils/                    # Validavimas, slaptažodžių ir flag maišymas
├── views/                    # EJS šablonai
│   └── partials/             # Bendros puslapių dalys
├── .env.example              # Aplinkos kintamųjų pavyzdys
├── .gitignore
├── package.json
├── package-lock.json
├── server.js                 # Pagrindinė Express aplikacija
└── README.md
```

Privatūs failai `.env`, `database/challenge-flags.json`, SQLite duomenų bazės ir `node_modules/` į Git saugyklą nekeliami.

## 7. Vietinis diegimas ir paleidimas

### 7.1. Reikalavimai

Reikalingi Git, Node.js 22 ir npm. Jei vietinėje sistemoje nėra tinkamų paruoštų natyviųjų bibliotekų paketų, gali reikėti C/C++ kompiliavimo įrankių ir Python.

### 7.2. Projekto atsisiuntimas ir priklausomybės

```powershell
git clone https://github.com/Marsi3tis/CryptoCTF.git
cd CryptoCTF
npm.cmd ci
```

Windows PowerShell pavyzdžiuose naudojama `npm.cmd`. Linux ir macOS sistemose naudokite `npm`.

### 7.3. Aplinkos konfigūravimas

Jeigu `.env` failo dar nėra, sukurkite jį pagal pateiktą pavyzdį (neperrašykite esamos konfigūracijos):

```powershell
Copy-Item .env.example .env
```

Vietinės aplinkos nustatymai:

```dotenv
PORT=3000
NODE_ENV=development
SESSION_SECRET=
```

Sugeneruokite savo 64 šešioliktainių simbolių sesijos raktą:

```powershell
node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"
```

Gautą reikšmę įrašykite į `SESSION_SECRET` savo `.env` faile. Nenaudokite svetimo ar viešai paskelbto rakto.

### 7.4. Pradinių uždavinių įrašymas

Norint įrašyti visus 15 pradinių uždavinių, reikalingas privatus `database/challenge-flags.json` failas. Jame kiekvieno uždavinio pavadinimas susietas su teisingu atsakymu. Failą reikia gauti iš projekto komandos saugiu būdu, atskirai nuo GitHub saugyklos.

Gavus failą, naujai vietinei duomenų bazei užpildyti vykdykite:

```powershell
npm.cmd run seed
```

Be šio failo galima paleisti aplikaciją su tuščiu katalogu, tačiau nebus galima užpildyti pradinio katalogo arba sėkmingai paleisti visų katalogo testų.

### 7.5. Serverio paleidimas

```powershell
npm.cmd start
```

Atidarykite [http://127.0.0.1:3000](http://127.0.0.1:3000) ir užregistruokite savo testavimo paskyrą.

### 7.6. Administratoriaus paskyra

Administratoriaus teises vietinėje testavimo aplinkoje gali suteikti projekto valdytojas. Pirmiausia reikia užregistruoti paskyrą, tada projekto terminale vykdyti:

```powershell
node scripts/makeAdmin.js testadmin
```

`testadmin` pakeiskite jau užregistruotos testavimo paskyros vardu. Viešai prieinamų numatytųjų administratoriaus slaptažodžių nėra.

### 7.7. Diegimas serveryje

Svetainė talpinama Microsoft Azure virtualioje mašinoje. Nginx priima HTTPS užklausas ir perduoda jas vietiniam Node.js procesui. Aplikacijos veikimą prižiūri systemd. Produkcinėje aplinkoje naudojama `NODE_ENV=production` ir atskira privati konfigūracija.

Atnaujinant svetainę naudojamas serverio `deploy.sh` skriptas: sukuriama DB atsarginė kopija, atsisiunčiami GitHub pakeitimai, įdiegiamos priklausomybės ir perkraunama aplikacija. Privati konfigūracija ir esamos duomenų bazės išsaugomos.

## 8. Saugumo priemonės

- Slaptažodžiai saugomi naudojant Argon2id ir atsitiktinę druską (*salt*).
- Sesijos identifikatorius regeneruojamas prisijungus, o atsijungus sesija sunaikinama. Sesijų slapukai turi `HttpOnly`, `SameSite=Lax` ir produkcinėje aplinkoje `Secure` atributus.
- Formų duomenys validuojami serveryje, ribojamas užklausų dydis.
- Naudojamos parametrizuotos SQL užklausos ir EJS duomenų kodavimas, mažinant SQL injection bei XSS riziką.
- Būseną keičiančioms užklausoms naudojama CSRF apsauga.
- Prieigos teisės tikrinamos serverio pusėje.
- Uždavinių atsakymai tikrinami serveryje pagal SHA-256 maišas. Pradinių atsakymų failas atskirtas nuo viešo kodo.
- CSV eksporte taikomas specialiųjų simbolių kodavimas ir apsauga nuo formulių interpretavimo.
- Klaidos apdorojamos atskirai, naudotojui neatskleidžiant vidinių sistemos detalių.
- Vietinėje versijoje įdiegta Content Security Policy (CSP), ribojanti resursų šaltinius. Jos diegimas į produkcinę aplinką atliekamas su galutiniu atnaujinimu.
- Serveryje naudojamas HTTPS, ugniasienė UFW, SSH raktai, Fail2Ban, automatiniai saugumo atnaujinimai ir vietinės SQLite atsarginės kopijos.

### Užklausų dažnio ribojimas

| Veiksmas | Limitas |
| --- | --- |
| Nesėkmingas prisijungimas | 5 bandymai per 15 minučių vienam IP adresui |
| Registracija | 5 bandymai per valandą vienam IP adresui |
| Flag pateikimas | 20 bandymų per minutę vienam prisijungusiam naudotojui |

Viršijus limitą grąžinamas HTTP 429 atsakymas. Skaitikliai saugomi aplikacijos atmintyje, todėl perkrovus procesą jie nustatomi iš naujo.

## 9. Testavimas

Automatiniai testai paleidžiami komanda:

```powershell
npm.cmd test
```

| Testavimo failas | Tikrinamos funkcijos |
| --- | --- |
| `challenges.test.js` | Kriptografijos uždavinių sprendimai ir pradinio katalogo duomenys. |
| `database.test.js` | Naudotojų vardų ir el. pašto adresų unikalumas. |
| `password.test.js` | Argon2id, atsitiktinė druska ir slaptažodžių tikrinimas. |
| `profile.test.js` | Rezultatų eksportavimas į CSV. |
| `registration.test.js` | Registracija laikinoje duomenų bazėje. |
| `validation.test.js` | Registracijos duomenų validavimas. |
| `rateLimit.test.js` | Prisijungimo, registracijos ir flag pateikimo ribojimai bei pakartotinio taškų skyrimo prevencija. |
| `admin.test.js` | Administratoriaus teisės ir CRUD operacijos. |
| `csrf.test.js` | Užklausų atmetimas be tinkamo CSRF žetono ir priėmimas su galiojančiu žetonu. |

Pagal komandos pateiktą paskutinio vietinio automatinio testavimo etapo patvirtinimą praėjo **31 iš 31 testų**. Po galutinių vertimų, konfigūracijos ir diegimo pakeitimų testai turi būti paleisti pakartotinai.

Papildomai rankiniu būdu tikrinamas svetainės veikimas skirtingose naršyklėse, mobiliuosiuose ekranuose, kalbų ir temų perjungimas, CSP suderinamumas, HTML bei CSS validumas ir prieinamumas. Galutiniai šių patikrinimų rezultatai pateikiami projekto ataskaitoje.

Projektas vykdomas komandoje. Pakeitimai fiksuojami Git įrašais. Individualus indėlis ir galutiniai testavimo rezultatai aprašomi projekto ataskaitoje.

## 10. Žinomi apribojimai

- Platforma skirta mokomiesiems kriptografijos uždaviniams, o ne virtualioms CTF laboratorijoms.
- Naudotojai patys nekuria uždavinių ir neskelbia viešų sprendimų aprašymų (*writeups*).
- Base64 režimas yra papildomas sąsajos teksto kodavimo režimas, o ne šifravimas ar atskira natūrali kalba.
- Naujai administratoriaus sukurtiems uždavinių aprašymams automatinis vertimas netaikomas. Nesant vertimo rodomas originalus tekstas.
- Pradiniam katalogui užpildyti ir visiems automatiniams testams reikalingas privatus atsakymų failas.
- Anksčiau į Git istoriją įrašyti atsakymai gali likti joje pasiekiami. Jų atskyrimas nuo naujausio kodo savaime nepanaikina ankstesnio paviešinimo.
- SQLite ir atmintyje laikomi užklausų skaitikliai pritaikyti vienam aplikacijos serveriui.
- Galutinis HTML, CSS, prieinamumo ir naršyklių testavimas bei paskutinių vietinių pakeitimų diegimas dar turi būti patvirtinti.

## 11. Šaltiniai ir DI naudojimas

- Projekto pradinis planas: [docs/PROJECT_PLAN.md](docs/PROJECT_PLAN.md).
- Naudotų bibliotekų versijos ir priklausomybių informacija: `package.json` ir `package-lock.json`; Bootstrap bei šriftų nuorodos pateiktos `views/partials/head.ejs` ir `views/partials/scripts.ejs`.
- Kuriant projektą naudota ChatGPT pagalba planuojant, rengiant ir aiškinant programinį kodą, taisant klaidas, kuriant automatinių testų scenarijus ir rengiant dokumentaciją. Galutinį kodą bei jo veikimą komanda tikrina savo aplinkoje.
- Paveikslėlių kilmę, naudojimo teises ir kitų išorinių išteklių šaltinius reikia patikslinti galutinėje ataskaitoje pagal faktiškai naudotus išteklius.

---

CryptoCTF – mokomasis komandinis projektas, skirtas informacijos pateikimo internete technologijų praktiniam darbui.
