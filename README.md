# Audio Processing Dashboard

Interaktívny prototyp na porovnanie zvukovej nahrávky pred a po potlačení šumu. Spracovanie zvuku prebieha v prehliadači.

## Inštalácia a spustenie

Vyžaduje Node.js 22.12 alebo novší a npm.

```bash
npm ci
npm run dev
```

Otvorte [http://localhost:5173](http://localhost:5173). Príkaz `npm run build` zostaví projekt do `dist/`.

## Scenáre

- **Hlavný.** V časti **Examples** vyberte **Voice with Background Noise** alebo pridajte vlastnú nahrávku cez **Choose File**. Kliknite na **Process Audio** a v spoločnom prehrávači prepínajte medzi **Original** a **Processed**. Čas prehrávania môžete meniť aj v grafoch.
- **Problémový.** Vyberte **Examples → Test file error** alebo otvorte poškodený súbor. Dialóg **File Reading Error** ponúkne **Choose Another File**. Ak už máte načítanú funkčnú nahrávku, po chybe zostane k dispozícii.
- **Zmena parametrov.** Upravte **Reduction Strength** a zopakujte spracovanie. Tlačidlo **Reset to Default** vráti pôvodné hodnoty.

Podporované formáty závisia od prehliadača. Najľahšie sa dá prototyp vyskúšať so súborom WAV alebo MP3 do 25 MB a s dĺžkou do 2 minút. Zvuk sa pre spracovanie vzorkuje na 16 kHz. Ukážka používa syntetický hlas, pridaný šum a pripravený prepis. Predvolené grafy ukážky pochádzajú z návrhu vo Figme. Grafy vlastných nahrávok sa počítajú z audia.

Táto implementácia vznikla priamo v Reacte podľa existujúcich obrazoviek vo Figma Design.

## Videoprezentácia

**Pred odovzdaním doplniť odkaz na YouTube s viditeľnosťou Unlisted.** Vo videu s dĺžkou do 3 minút predveďte porovnanie zvuku, chybu čítania a jej riešenie aj zobrazenie pri úzkej šírke.

## Reflexia

- **Rozhodnutie v digitálnom prototype.** Tlačidlo **Drop File** a tlačidlo **Examples** smerovali na výber ukážky. Pri implementácii sa tieto akcie rozdelili. **Drop File** umožňuje otvoriť vlastný súbor a **Examples** poskytuje nahrávku aj simulovanú chybu. Zmena vychádza z kontroly prechodov vo Figme.
- **Otvorený problém.** Automatický prepis vlastnej nahrávky zostal mimo rozsahu. Prepis, jeho kopírovanie a stiahnutie fungujú pri ukážkovej nahrávke.
- **Ďalšia iterácia.** Pri teste s používateľmi by som sledoval, či vedia po chybe nahrať iný súbor a porovnať obe verzie v rovnakom čase. Na mobile by som sledoval aj to, či objavia možnosť posunu času priamo v grafe.

## Deklarácia použitia generatívnej AI

- **Použitie AI.** Áno.
- **Nástroj.** OpenAI Codex.
- **Účel.** Analýza digitálneho prototypu, vytvorenie kódu React a CSS.
- **Kritické posúdenie.** Pred odovzdaním doplňte vlastný konkrétny príklad výstupu AI, ktorý ste upravili alebo odmietli, spolu s dôvodom. [Pravidlá predmetu](https://kurzy.kpi.fei.tuke.sk/ux/ai.html)

## Overenie

```bash
npx playwright install chromium
npm test
```

Testy pokrývajú načítanie, prehrávanie, časovú os, spracovanie, chybový stav, obnovenie nastavení, prepis a rozloženie pri šírke 320 px. Súčasťou je automatizovaná kontrola prístupnosti pomocou axe. Používateľské testovanie implementácie neprebehlo.

## Štruktúra projektu

- `src/App.jsx` skladá dashboard.
- `src/components/` obsahuje grafy, prehrávač, nastavenia, dialógy a prepis.
- `src/audio/` obsahuje dekódovanie súborov, prehrávanie, potlačenie šumu a výpočet grafov.
- `src/useDashboard.js` spravuje stav načítania a spracovania.
- `tests/` obsahuje automatizované scenáre.
