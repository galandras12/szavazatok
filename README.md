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

## Hírek és események (`news.js`)
A patkó bal oldalán a párthoz nem köthető események, a jobb oldalán a pártok hírei jelennek meg (legfeljebb 4 esemény és 3 párthír, az idővonal dátumát megelőző 10 hónapból). Ha nincs esemény, az aktuális felmérés kártyája látszik. A címek és linkek a kiadóké (HVG, Index, 444, Telex, Átlátszó, Portfolio), az összefoglalók sajátok. A válogatás nem teljes. A `window.COMMISSIONED` azokat a méréseket jelöli, amelyeknél a hivatkozott cikk megnevezi a megrendelőt.

## Zárókép és visszatekerés
Ha az automatikus lejátszás az idővonal végére ér, teljes képernyős zárókép jelenik meg 30 másodpercre (a 2010-es kiinduló értékekkel összevetve), majd fekete-fehér VHS-visszatekerés után elölről indul. Az „Maradok itt”, az `Esc` vagy a szóköz megállítja.

Az események között migrációs, háborús, államadósság- és forintárfolyam-hírek is vannak, saját színnel. A fordulópontok (`pin`) a többi hírnél tovább maradnak láthatók.

## TV-távirányító és érintés
| Gomb | Hatás |
|---|---|
| Play/Pause, OK | megállítás / folytatás |
| Stop | megállítás |
| Előre / vissza tekerés | egy lépés az idővonalon (és megáll) |
| Érintés vagy kattintás üres felületen | megállítás / folytatás |

A médiagombok csak akkor működnek, ha a TV böngészője továbbadja őket az oldalnak.
