# Kikin klavír

Webová appka na učenie klavíra. Tóny padajú na klávesy, hrá sa na skutočnom klavíri a appka počúva cez mikrofón.

- Spustenie: otvor `index.html` v prehliadači Chrome, alebo celý priečinok nahraj na GitHub Pages. Nič netreba inštalovať.
- Jeden súbor na prenášanie: `node scripts/build.js` vytvorí `dist/kikin-klavir.html`.
- Pesničky: `js/songs.js`, zápis je vysvetlený na začiatku súboru.
- Rozpoznávanie tónov: `js/detector.js`. Zvuk sa spracúva len v počítači, nikam sa neposiela.
- Testy: `node --test test/*.test.js`

Hviezdičky a nastavenia sa ukladajú v prehliadači.
