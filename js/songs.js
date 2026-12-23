/* Pesničky. Zápis: NÔTA[#|b][oktáva]:dĺžka v dobách. Oktáva 4 je stredná a netreba ju písať, dĺžka 1 tiež nie.
   "-" je pauza. Zvislé čiary sú len pre oči. "left" je ľavá ruka.
   "text" má jednu slabiku na každý tón pravej ruky, "_" samostatne znamená, že slabika trvá ďalej. */
(function (root) {
  'use strict';
  const LEVELS = [
    { id: 1, name: 'Prvé tóny', note: 'Biele klávesy od C po A, ruka skoro ostáva na mieste' },
    { id: 2, name: 'Celá stupnica', note: 'Od C po vysoké C' },
    { id: 3, name: 'Už to znie', note: 'Viac kláves a prvá čierna' },
    { id: 4, name: 'Malá klaviristka', note: 'Skutočné klavírne skladby' },
    { id: 5, name: 'Dve ruky', note: 'Ľavá ruka sa pridáva' },
  ];
  const twA = 'C C G G | A A G:2 | F F E E | D D C:2', twB = 'G G F F | E E D:2 | G G F F | E E D:2';
  const odA = 'E E F G | G F E D | C C D E | E:1.5 D:.5 D:2', odB = 'E E F G | G F E D | C C D E | D:1.5 C:.5 C:2';
  const odC = 'D D E C | D E:.5 F:.5 E C | D E:.5 F:.5 E D | C D G:2';
  const tn = [
    { name: 'Tichá noc', n: 'G:1.5 A:.5 G | E:3 | G:1.5 A:.5 G | E:3', left: 'C3:3 | C3:3 | C3:3 | C3:3' },
    { name: 'Vyššie', n: 'D5:2 D5 | B:3 | C5:2 C5 | G:3', left: 'G3:3 | G3:3 | C3:3 | C3:3' },
    { name: 'Hojdavá', n: 'A:2 A | C5:1.5 B:.5 A | G:1.5 A:.5 G | E:3 | A:2 A | C5:1.5 B:.5 A | G:1.5 A:.5 G | E:3', left: 'F3:3 | F3:3 | C3:3 | C3:3 | F3:3 | F3:3 | C3:3 | C3:3' },
    { name: 'Najvyššie', n: 'D5:2 D5 | F5:1.5 D5:.5 B | C5:3 | E5:3', left: 'G3:3 | G3:3 | C3:3 | C3:3' },
    { name: 'Záver', n: 'C5:1.5 G:.5 E | G:1.5 F:.5 D | C:3 | -:3', left: 'C3:3 | G3:3 | C3:3 | -:3' },
  ];
  const noLeft = ps => ps.map(({ name, n }) => ({ name, n }));
  const SONGS = [
    { id: 'cde', level: 1, title: 'Rozcvička C D E', sub: 'Tri prsty', bpm: 80, beats: 4, parts: [
      { name: 'Hore', n: 'C D E:2 | C D E:2' }, { name: 'Dole', n: 'E D C:2 | E D C:2' }, { name: 'Hore aj dole', n: 'C D E E | E D C:2' } ] },
    { id: 'pat', level: 1, title: 'Rozcvička piatich prstov', sub: 'Každý prst má svoj kláves', bpm: 80, beats: 4, parts: [
      { name: 'Hore', n: 'C D E F | G:4' }, { name: 'Dole', n: 'G F E D | C:4' }, { name: 'Preskakovanie', n: 'C E D F | E G C:2' } ] },
    { id: 'medvedku', level: 1, title: 'Medveďku, daj labku', sub: 'Slovenská ľudová', bpm: 82, beats: 4, parts: [
      { name: 'Medveďku, daj labku', n: 'C D E - | E D C - | C D E - | E D C -', text: 'Med- veď- ku, daj lab- ku, pôj- de- me na svad- bu.' },
      { name: 'Medvedica ráno vstala', n: 'E:.5 F:.5 G:.5 G:.5 G:.5 F:.5 E:.5 D:.5 | D:.5 E:.5 F:.5 F:.5 G:.5 F:.5 E:.5 D:.5', text: 'Med- ve- di- ca rá- no vsta- la, všet- ky de- ti vy- chys- ta- la,' },
      { name: 'Záver', n: 'C D E - | E D C - | C D E - | E D C -', text: 'med- veď- ku, daj lab- ku, pôj- de- me na svad- bu.' } ] },
    { id: 'kohutik', level: 1, title: 'Kohútik jarabý', sub: 'Slovenská ľudová', bpm: 76, beats: 2, parts: [
      { name: 'Kohútik jarabý', n: 'C:.5 D:.5 E | F F:.5 F:.5 | F:.5 E:.5 D | E E:.5 E:.5', text: 'Ko- hú- tik ja- ra- bý, ne- choď do zá- hra- dy,' },
      { name: 'Polámeš ľaliu', n: 'E:.5 D:.5 C | D D:.5 D:.5 | D:.5 E:.5 D | C C:.5 C:.5', text: 'po- lá- meš ľa- li- u, po- tom ťa za- bi- jú.' } ] },
    { id: 'malicka', level: 1, title: 'Maličká som', sub: 'Slovenská ľudová', bpm: 76, beats: 2, parts: [
      { name: 'Maličká som', n: 'E:.5 E:.5 D | C - | E:.5 E:.5 D | C -', text: 'Ma- lič- ká som, hús- ky pa- siem,' },
      { name: 'Tancovala by som', n: 'C:.5 E:.5 C:.5 E:.5 | C E | F:.5 E:.5 D | G -', text: 'tan- co- va- la by som, až sa tra- siem,' },
      { name: 'Záver', n: 'C:.5 E:.5 C:.5 E:.5 | C E | F:.5 E:.5 D | C -', text: 'tan- co- va- la by som, až sa tra- siem.' } ] },
    { id: 'ovcaci', level: 1, title: 'Ovčáci, čtveráci', sub: 'Česká ľudová', bpm: 84, beats: 2, parts: [
      { name: 'Ovčáci', n: 'C E | G - | C E | G -', text: 'Ov- čá- ci, čtve- rá- ci,' },
      { name: 'Záver', n: 'E:.5 E:.5 D:.5 E:.5 | F D | E:.5 E:.5 D:.5 E:.5 | F D | E D | C -', text: 'vy ste na- ší vič- ku i tu čo- čo- vič- ku vy- pás- li.' } ] },
    { id: 'brana', level: 1, title: 'Zlatá brána', sub: 'Slovenská ľudová', bpm: 84, beats: 2, parts: [
      { name: 'Zlatá brána', n: 'G A | G E | G A | G E', text: 'Zla- tá brá- na o- tvo- re- ná,' },
      { name: 'Zlatým kľúčom', n: 'G A | G E | G A | G E', text: 'zla- tým kľú- čom po- do- pre- ná.' },
      { name: 'Kto do nej vojde', n: 'G G:.5 E:.5 | G G | G G:.5 E:.5 | G G', text: 'Kto do nej voj- de, hla- va mu zoj- de,' },
      { name: 'Záver', n: 'G:.5 G:.5 G:.5 G:.5 | G:.5 E:.5 G | G:.5 E:.5 G:.5 G:.5 | E:.5 E:.5 E', text: 'či je o- na, či je on, ne- pus- tím ho z_brá- ny von.' } ] },
    { id: 'pec', level: 1, title: 'Pec nám spadla', sub: 'Slovenská ľudová', bpm: 108, beats: 4, parts: [
      { name: 'Pec nám spadla', n: 'G E E E | G E E E | G G A G | G F F:2', text: 'Pec nám spad- la, pec nám spad- la, kto- že nám ju po- sta- ví,' },
      { name: 'Starý peciar', n: 'F D D D | F D D D | F F G F | F E E:2', text: 'sta- rý pe- ciar nie je do- ma a mla- dý to ne- spra- ví.' } ] },
    { id: 'pes', level: 1, title: 'Skákal pes', sub: 'Česká ľudová', bpm: 80, beats: 2, parts: [
      { name: 'Skákal pes', n: 'G:.5 G:.5 E | G:.5 G:.5 E | G:.5 G:.5 A:.5 G:.5 | G F', text: 'Ská- kal pes přes o- ves, přes ze- le- nou lou- ku,' },
      { name: 'Šel za ním', n: 'F:.5 F:.5 D | F:.5 F:.5 D | F:.5 F:.5 G:.5 F:.5 | F E', text: 'šel za ním mys- li- vec, pé- ro na klo- bou- ku.' } ] },
    { id: 'prsi', level: 1, title: 'Prší, prší, len sa leje', sub: 'Slovenská ľudová', bpm: 80, beats: 2, parts: [
      { name: 'Prší, prší', n: 'G:.5 G:.5 A:.5 G:.5 | G:.5 G:.5 A:.5 G:.5 | G:.5 G:.5 A:.5 G:.5 | G:.5 G:.5 A:.5 G:.5', text: 'Pr- ší, pr- ší, len sa le- je, ne- za- tvá- raj mi- lá dve- re,' },
      { name: 'Milá má', n: 'F:.5 F:.5 F | E:.5 E:.5 E | D:.5 D:.5 G:.5 G:.5 | C:.5 C:.5 C', text: 'mi- lá má, du- ša má, ne- za- tvá- raj pred na- ma.' } ] },
    { id: 'mary', level: 1, title: 'Mary mala ovečku', sub: 'Mary Had a Little Lamb', bpm: 96, beats: 4, parts: [
      { name: 'Začiatok', n: 'E D C D | E E E:2 | D D D:2 | E G G:2' }, { name: 'Záver', n: 'E D C D | E E E E | D D E D | C:4' } ] },
    { id: 'rolnicky', level: 1, title: 'Rolničky', sub: 'Jingle Bells, refrén', bpm: 112, beats: 4, parts: [
      { name: 'Rolničky, rolničky', n: 'E E E:2 | E E E:2 | E G C:1.5 D:.5 | E:4' },
      { name: 'Hore na F', n: 'F F F:1.5 F:.5 | F E E E:.5 E:.5 | E D D E | D:2 G:2' },
      { name: 'Ešte raz', n: 'E E E:2 | E E E:2 | E G C:1.5 D:.5 | E:4' },
      { name: 'Záver', n: 'F F F:1.5 F:.5 | F E E E:.5 E:.5 | G G F D | C:4' } ] },
    { id: 'oda', level: 1, title: 'Óda na radosť', sub: 'Ludwig van Beethoven', bpm: 100, beats: 4, parts: [
      { name: 'Prvá', n: odA }, { name: 'Druhá', n: odB }, { name: 'Stred', n: odC }, { name: 'Záver', n: odB } ] },

    { id: 'stupnica', level: 2, title: 'Celá stupnica', sub: 'C D E F G A B C', bpm: 80, beats: 4, parts: [
      { name: 'Hore', n: 'C D E F | G A B C5' }, { name: 'Dole', n: 'C5 B A G | F E D C' } ] },
    { id: 'jedna', level: 2, title: 'Jedna druhej riekla', sub: 'Slovenská ľudová', bpm: 80, beats: 2, parts: [
      { name: 'Jedna druhej riekla', n: 'C:.5 E:.5 C:.5 E:.5 | G G | C:.5 E:.5 C:.5 E:.5 | G G', text: 'Jed- na dru- hej riek- la, keď ko- lá- če piek- la,' },
      { name: 'Požičaj mi lopaty', n: 'C5:.5 B:.5 A:.5 G:.5 | F:.5 G:.5 A | G:.5 F:.5 E:.5 D:.5 | C C', text: 'po- ži- čaj mi lo- pa- ty, ak si už na- piek- la,' },
      { name: 'Ešte raz', n: 'C5:.5 B:.5 A:.5 G:.5 | F:.5 G:.5 A | G:.5 F:.5 E:.5 D:.5 | C C', text: 'po- ži- čaj mi lo- pa- ty, ak si už na- piek- la.' } ] },
    { id: 'hviezdicka', level: 2, title: 'Blikaj, blikaj, hviezdička', sub: 'Twinkle, Twinkle, Little Star', bpm: 92, beats: 4, parts: [
      { name: 'Začiatok', n: twA }, { name: 'Stred', n: twB }, { name: 'Záver', n: twA } ] },
    { id: 'most', level: 2, title: 'Londýnsky most', sub: 'London Bridge', bpm: 104, beats: 4, parts: [
      { name: 'Začiatok', n: 'G:1.5 A:.5 G F | E F G:2 | D E F:2 | E F G:2' }, { name: 'Záver', n: 'G:1.5 A:.5 G F | E F G:2 | D:2 G:2 | E C:3' } ] },
    { id: 'jakub', level: 2, title: 'Brat Jakub', sub: 'Frère Jacques', bpm: 100, beats: 4, parts: [
      { name: 'Prvá', n: 'C D E C | C D E C' }, { name: 'Druhá', n: 'E F G:2 | E F G:2' },
      { name: 'Rýchla', n: 'G:.5 A:.5 G:.5 F:.5 E C | G:.5 A:.5 G:.5 F:.5 E C' }, { name: 'Bim bam', n: 'C G C:2 | C G C:2' } ] },
    { id: 'donald', level: 2, title: 'Strýko Donald mal farmu', sub: 'Old MacDonald', bpm: 108, beats: 4, parts: [
      { name: 'Začiatok', n: 'G G G D | E E D:2 | B B A A | G:4' },
      { name: 'Zvieratká', n: 'D:.5 D:.5 G G G | D:.5 D:.5 G G G | G:.5 G:.5 G G:.5 G:.5 G | G:.5 G:.5 G:.5 G:.5 G G' },
      { name: 'Záver', n: 'G G G D | E E D:2 | B B A A | G:4' } ] },
    { id: 'lodka', level: 2, title: 'Vesluj, vesluj, loďka', sub: 'Row, Row, Row Your Boat', bpm: 84, beats: 3, parts: [
      { name: 'Pokojná voda', n: 'C:1.5 C:1.5 | C D:.5 E:1.5 | E D:.5 E F:.5 | G:3' },
      { name: 'Vlnky', n: 'C5:.5 C5:.5 C5:.5 G:.5 G:.5 G:.5 | E:.5 E:.5 E:.5 C:.5 C:.5 C:.5 | G F:.5 E D:.5 | C:3' } ] },
    { id: 'buvaj', level: 2, title: 'Búvaj, dieťa krásne', sub: 'Slovenská koleda', bpm: 50, beats: 2, parts: [
      { name: 'Búvaj, dieťa krásne', n: 'G:.5 C5:.5 G:.5 E:.5 | F D | G:.5 C5:.5 G:.5 E:.5 | F D', text: 'Bú- vaj, die- ťa krás- ne, u- lo- že- né v_jas- le.' },
      { name: 'Búvaj, búvaj', n: 'E:.5 E:.5 D:.5 G:.5 | F:.5 E:.5 D | E:.5 E:.5 D:.5 G:.5 | F:.5 E:.5 D', text: 'Bú- vaj, bú- vaj pa- cho- ľa, mi- los- ti- vé Je- zu- ľa!' },
      { name: 'Budeme ťa kolísať', n: 'C:.5 E:.5 G:.5 E:.5 | F:.5 A:.5 G | C:.5 E:.5 G:.5 F:.5 | D:.5 D:.5 C', text: 'Bu- de- me ťa ko- lí- sať, a- bys mo- hol dob- re spať.' },
      { name: 'Ježiško náš milý', n: 'G:.5 C5:.5 G:.5 E:.5 | F D | G:.5 C5:.5 G:.5 E:.5 | F D', text: 'Je- žiš- ko náš mi- lý, a- by sa ti sni- li' },
      { name: 'Záver', n: 'C:.5 C5:.5 B:.5 A:.5 | G:2 | G:.5 A:.5 F:.5 D:.5 | C:2', text: 'veľ- mi krás- ne sny, veľ- mi krás- ne sny.' } ] },
    { id: 'radost', level: 2, title: 'Radosť svetu', sub: 'Joy to the World, koleda', bpm: 92, beats: 4, parts: [
      { name: 'Dole schodmi', n: 'C5:2 B:1.5 A:.5 | G:3 F | E:2 D:2 | C:3 -' },
      { name: 'Hore schodmi', n: '-:3 G | A:3 A | B:3 B | C5:3 -' },
      { name: 'Hojdačka', n: '-:3 C5 | C5 B A G | G:1.5 F:.5 E C5 | C5 B A G | G:1.5 F:.5 E -' },
      { name: 'Opakovanie', n: '-:3 E | E E E E:.5 F:.5 | G:3 F:.5 E:.5 | D D D D:.5 E:.5 | F:3 E:.5 D:.5' },
      { name: 'Záver', n: 'C C5:2 A | G:1.5 F:.5 E F | E:2 D:2 | C:4' } ] },

    { id: 'ticha', level: 3, title: 'Tichá noc', sub: 'Franz Xaver Gruber, koleda', bpm: 84, beats: 3, parts: noLeft(tn) },
    { id: 'cizicek', level: 3, title: 'Čížiček, čížiček', sub: 'Slovenská ľudová', bpm: 76, beats: 2, parts: [
      { name: 'Čížiček', n: 'C:.5 B3:.5 C:.5 D:.5 | E C | D C:.5 B3:.5 | C G3', text: 'Čí- ži- ček, čí- ži- ček, vtá- čik ma- lič- ký,' },
      { name: 'Či ty vieš', n: 'C:.5 B3:.5 C:.5 D:.5 | E C | D:.5 D:.5 C:.5 B3:.5 | C -', text: 'či ty vieš čí- ži- ček, a- ko se- jú mak?' },
      { name: 'Ej, tak, tak', n: 'F:.5 F:.5 D | E:.5 E:.5 C | D:.5 D:.5 B3 | C:.5 D:.5 E', text: 'Ej, tak, tak, se- jú mak, ej, tak, tak, se- jú mak,' },
      { name: 'Záver', n: 'F:.5 F:.5 D | E:.5 E:.5 C | D:.5 D:.5 B3 | C:.5 E:.5 C', text: 'ej, tak, tak, se- jú mak, ej, tak, tak, se- jú mak.' } ] },
    { id: 'narodil', level: 3, title: 'Narodil sa Kristus Pán', sub: 'Slovenská koleda', bpm: 116, beats: 4, parts: [
      { name: 'Narodil sa', n: 'C D E F# | G G G:2 | F# G A:2 | G:4', text: 'Na- ro- dil sa Kris- tus Pán, ve- seľ- me sa!' },
      { name: 'Z ruže kvietok', n: 'G G F F | E E D:2 | E F E D | C:4', text: 'Z_ru- že kvie- tok vzkvi- tol nám, ra- duj- me _ sa!' },
      { name: 'Z života čistého', n: 'E D E F | G:2 E:2 | E D E F | G:2 E:2', text: 'Z_ži- vo- ta čis- té- ho, z_ro- du krá- ľovs- ké- ho,' },
      { name: 'Záver', n: 'C:2 A:2 | G:4 | F E D:2 | C:4', text: 'Kris- tus Pán na- ro- dil sa.' } ] },
    { id: 'tancuj', level: 3, title: 'Tancuj, tancuj, vykrúcaj', sub: 'Slovenská ľudová', bpm: 88, beats: 2, parts: [
      { name: 'Tancuj, tancuj', n: 'A A | C5 C5 | C5:.5 Bb Bb:.5 | C5:.5 Bb Bb:.5', text: 'Tan- cuj, tan- cuj, vy- krú- caj, vy- krú- caj,' },
      { name: 'Len mi piecku', n: 'G G | Bb Bb | Bb:.5 A A:.5 | Bb:.5 A A:.5', text: 'len mi piec- ku ne- zrú- caj, ne- zrú- caj,' },
      { name: 'Dobrá piecka', n: 'F F | A A | A:.5 G G:.5 | A:.5 G G:.5', text: 'dob- rá piec- ka na zi- mu, na zi- mu,' },
      { name: 'Nemá každý', n: 'C C | D E | G:.5 F F:.5 | G:.5 F F:.5', text: 'ne- má kaž- dý pe- ri- nu, pe- ri- nu.' },
      { name: 'Tralala', n: 'A:1.5 F:.5 | C C | Bb:1.5 G:.5 | E D', text: 'Tra- la- la- la, tra- la- la- la,' },
      { name: 'Záver', n: 'C C | D E | G:.5 F F:.5 | G:.5 F F:.5', text: 'tra- la- la- la, la- la- la, la- la- la.' } ] },
    { id: 'vela', level: 3, title: 'Veľa šťastia, zdravia', sub: 'Happy Birthday', bpm: 92, beats: 3, parts: [
      { name: 'Prvý raz', n: '-:2 C:.75 C:.25 | D C F | E:2 -' }, { name: 'Druhý raz', n: '-:2 C:.75 C:.25 | D C G | F:2 -' },
      { name: 'Meno', n: '-:2 C:.75 C:.25 | C5 A F | E D -' }, { name: 'Záver', n: '-:2 Bb:.75 Bb:.25 | A F G | F:3' } ] },
    { id: 'vianoce', level: 3, title: 'Prajeme veselé Vianoce', sub: 'We Wish You a Merry Christmas', bpm: 120, beats: 3, parts: [
      { name: 'Prvá', n: '-:2 C | F F:.5 G:.5 F:.5 E:.5 | D D D | G G:.5 A:.5 G:.5 F:.5 | E C -' },
      { name: 'Druhá', n: '-:2 C | A A:.5 Bb:.5 A:.5 G:.5 | F D C:.5 C:.5 | D G E | F:2 -' },
      { name: 'Refrén', n: '-:2 C | F F F | E:2 E | F E D | C:2 -' },
      { name: 'Záver', n: '-:2 G | A G F | C5 C C:.5 C:.5 | D G E | F:3' } ] },
    { id: 'jedlicka', level: 3, title: 'Ó, jedľa krásna', sub: 'O Tannenbaum, koleda', bpm: 88, beats: 3, parts: [
      { name: 'Prvá', n: '-:2 C | F:.75 F:.25 F G | A:.75 A:.25 A:1.5 A:.5 | G:.5 A:.5 Bb E | G F -' },
      { name: 'Stred', n: '-:2.5 C5:.5 | C5:.5 A:.5 D5:1.5 C5:.5 | C5:.5 Bb:.5 Bb:1.5 Bb:.5 | Bb:.5 G:.5 C5:1.5 Bb:.5 | Bb:.5 A:.5 A -' },
      { name: 'Záver', n: '-:2 C | F:.75 F:.25 F G | A:.75 A:.25 A:1.5 A:.5 | G:.5 A:.5 Bb E | G F:2' } ] },

    { id: 'menuet', level: 4, title: 'Menuet G dur', sub: 'Christian Petzold', bpm: 100, beats: 3, parts: [
      { name: 'Prvá', n: 'D5 G:.5 A:.5 B:.5 C5:.5 | D5 G G | E5 C5:.5 D5:.5 E5:.5 F#5:.5 | G5 G G' },
      { name: 'Druhá', n: 'C5 D5:.5 C5:.5 B:.5 A:.5 | B C5:.5 B:.5 A:.5 G:.5 | F# G:.5 A:.5 B:.5 G:.5 | A:3' },
      { name: 'Tretia', n: 'D5 G:.5 A:.5 B:.5 C5:.5 | D5 G G | E5 C5:.5 D5:.5 E5:.5 F#5:.5 | G5 G G' },
      { name: 'Záver', n: 'C5 D5:.5 C5:.5 B:.5 A:.5 | B C5:.5 B:.5 A:.5 G:.5 | A B:.5 A:.5 G:.5 F#:.5 | G:3' } ] },
    { id: 'eliska', level: 4, title: 'Pre Elišku', sub: 'Ludwig van Beethoven, hlavná téma', bpm: 66, beats: 1.5, parts: [
      { name: 'Téma', n: '-:1 E5:.25 D#5:.25 | E5:.25 D#5:.25 E5:.25 B:.25 D5:.25 C5:.25 | A:.5 -:.25 C:.25 E:.25 A:.25 | B:.5 -:.25 E:.25 G#:.25 B:.25 | C5:.5 -:1' },
      { name: 'Téma inak', n: '-:.75 E:.25 E5:.25 D#5:.25 | E5:.25 D#5:.25 E5:.25 B:.25 D5:.25 C5:.25 | A:.5 -:.25 C:.25 E:.25 A:.25 | B:.5 -:.25 E:.25 C5:.25 B:.25 | A:1.5' },
      { name: 'Stred', n: '-:.75 B:.25 C5:.25 D5:.25 | E5:.75 G:.25 F5:.25 E5:.25 | D5:.75 F:.25 E5:.25 D5:.25 | C5:.75 E:.25 D5:.25 C5:.25 | B:1.5' } ] },
    { id: 'kanon', level: 4, title: 'Kánon', sub: 'Johann Pachelbel, zjednodušený, v C dur', bpm: 80, beats: 4, parts: [
      { name: 'Pomaly', n: 'E5:2 D5:2 | C5:2 B:2 | A:2 G:2 | A:2 B:2' }, { name: 'Nižšie', n: 'C5:2 B:2 | A:2 G:2 | F:2 E:2 | F:2 G:2' },
      { name: 'Spolu', n: 'E5 C5 D5 B | C5 A B G | A F G E | A F B D5 | C5:4' } ] },

    { id: 'hviezdicka2', level: 5, title: 'Hviezdička pre dve ruky', sub: 'Ľavá hrá dlhé tóny', bpm: 76, beats: 4, parts: [
      { name: 'Začiatok', n: twA, left: 'C3:4 | F3:2 C3:2 | F3:2 C3:2 | G3:2 C3:2' }, { name: 'Stred', n: twB, left: 'C3:2 F3:2 | C3:2 G3:2 | C3:2 F3:2 | C3:2 G3:2' },
      { name: 'Záver', n: twA, left: 'C3:4 | F3:2 C3:2 | F3:2 C3:2 | G3:2 C3:2' } ] },
    { id: 'oda2', level: 5, title: 'Óda na radosť pre dve ruky', sub: 'Ludwig van Beethoven', bpm: 84, beats: 4, parts: [
      { name: 'Prvá', n: odA, left: 'C3:4 | G3:4 | C3:4 | G3:4' }, { name: 'Druhá', n: odB, left: 'C3:4 | G3:4 | C3:4 | G3:2 C3:2' },
      { name: 'Stred', n: odC, left: 'G3:2 C3:2 | G3:2 C3:2 | G3:2 C3:2 | D3:2 G3:2' }, { name: 'Záver', n: odB, left: 'C3:4 | G3:4 | C3:4 | G3:2 C3:2' } ] },
    { id: 'ticha2', level: 5, title: 'Tichá noc pre dve ruky', sub: 'Franz Xaver Gruber', bpm: 76, beats: 3, parts: tn },
  ];
  const SEMI = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
  function parse(str, hand) {
    let t = 0; const notes = [];
    for (const tok of str.replace(/\|/g, ' ').trim().split(/\s+/)) {
      const m = /^(-|([A-G])([#b]?)(\d?))(?::([\d.]+))?$/.exec(tok);
      if (!m) throw new Error('Zlý zápis noty: ' + tok);
      const d = m[5] ? parseFloat(m[5]) : 1;
      if (m[1] !== '-') notes.push({ t, d, hand, name: m[2] + m[3], midi: 12 * ((m[4] ? +m[4] : 4) + 1) + SEMI[m[2]] + (m[3] === '#' ? 1 : m[3] === 'b' ? -1 : 0) });
      t += d;
    }
    return { notes, len: t };
  }
  function build(song) {
    let t0 = 0; const notes = [], parts = [];
    song.parts.forEach((p, pi) => {
      const r = parse(p.n, 'R');
      if (p.text) { const w = p.text.split(' '); if (w.length !== r.notes.length) throw new Error(`${song.id}/${p.name}: ${w.length} slabík, ${r.notes.length} tónov`); r.notes.forEach((n, i) => { n.syl = w[i] === '_' ? '' : w[i].replace('_', ' '); }); }
      const all = [...r.notes];
      let len = r.len;
      if (p.left) { const l = parse(p.left, 'L'); if (l.len !== len) throw new Error(song.id + '/' + p.name + ': ruky nemajú rovnakú dĺžku'); all.push(...l.notes); }
      all.sort((a, b) => a.t - b.t || a.midi - b.midi).forEach(n => notes.push({ ...n, t: n.t + t0, part: pi }));
      parts.push({ name: p.name, from: t0, to: t0 + len });
      t0 += len;
    });
    return { ...song, notes, partRanges: parts, len: t0, poly: song.parts.some(p => p.left) };
  }
  const api = { LEVELS, SONGS, build, parse };
  if (typeof module !== 'undefined') module.exports = api; else root.KikaSongs = api;
})(this);
