# szavazatok

Animált szavazati számláló: a magyar pártok támogatottsága 2010 és 2026 között
(Medián, 21 Kutatóközpont, Republikon, Ipsos, TÁRKI, hivatalos listás eredmények). Statikus oldal, build lépés nélkül.

## Közzététel GitHub Pages-en

Settings → Pages → *Deploy from a branch* → `main` / `/ (root)`.

## Fájlok

| Fájl | Tartalom |
|---|---|
| `index.html`, `style.css`, `app.js` | az oldal |
| `data.js` | az adatok; minden rekordban ott a forrás URL-je |

## Kezelés

Szóköz: lejátszás/megállítás · ← →: léptetés · F: teljes képernyő. A csúszka vagy az idősáv
használata megállítja a lejátszást.

## Az adatokról

- A kutatások értékei a Wikipedia kutatástáblázataiból származnak (CC BY-SA 4.0), a 2010–2012
  közötti időszak korabeli sajtócikkekből és egy Republikon-elemzésből (Ipsos, TÁRKI, Medián; biztos szavazó pártválasztók).
- Kormányközeli kötődésű intézetek (Nézőpont, Századvég) nincsenek az adatok között.
- A dátum a terepmunka utolsó napja (2010 elején a közzététel napja); ha a forrás csak hónapot ad, a nap hiányzik.
- 21 Kutatóközpont adat 2023-tól, Republikon adat 2016-tól szerepel. 2011 márciusára, júniusára, októberére, valamint 2012 januárjára, márciusára, áprilisára és augusztusára nincs adat.
- A hivatalos eredmények a listás szavazatszámokból számolt arányok.
- Közös ellenzéki listák (2014, 2020–2022, 2024) külön „Közös lista” sávon jelennek meg, mert pártokra nem bonthatók.
- Az „Egyéb” = 100 % mínusz a külön feltüntetett pártok (benne pl. LMP, Momentum).
