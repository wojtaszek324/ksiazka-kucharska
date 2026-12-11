// Przykładowe przepisy. Składnik = [id produktu z products.js, ilość na `servings` porcji].
// Kolejność na liście = kolejność stron w książce.
export const recipes = [
  {
    id: 'nalesniki', title: 'Naleśniki z twarogiem', category: 'Śniadania', minutes: 35, servings: 4,
    intro: 'Cienkie, miękkie, z lekko słodkim twarogiem. Ciasto może poczekać w lodówce do rana.',
    ingredients: [['maka', 200], ['mleko', 400], ['jajko', 2], ['oliwa', 2], ['twarog', 400], ['cukier', 40]],
    steps: [
      'Zmiksuj mąkę, mleko, jajka i łyżkę oliwy na gładkie ciasto. Odstaw na 15 minut.',
      'Rozetrzyj twaróg z cukrem widelcem.',
      'Rozgrzej patelnię posmarowaną resztą oliwy. Smaż cienkie naleśniki po minucie z każdej strony.',
      'Posmaruj twarogiem, złóż na ćwiartki i podawaj ciepłe.',
    ],
  },
  {
    id: 'krem-z-dyni', title: 'Krem z pieczonej dyni', category: 'Zupy', minutes: 55, servings: 4,
    intro: 'Pieczenie wydobywa z dyni słodycz, więc zupa nie potrzebuje wielu dodatków.',
    ingredients: [['dynia', 1000], ['marchew', 2], ['cebula', 1], ['czosnek', 3], ['oliwa', 2], ['bulion', 700], ['smietanka', 100]],
    steps: [
      'Nagrzej piekarnik do 200°C. Pokrój dynię, marchew i cebulę w dużą kostkę.',
      'Wymieszaj warzywa i czosnek z oliwą, posól i piecz 35 minut.',
      'Przełóż do garnka, zalej bulionem i gotuj 5 minut.',
      'Zblenduj na gładko, wlej śmietankę i dopraw do smaku.',
    ],
  },
  {
    id: 'makaron', title: 'Penne z kurczakiem i szpinakiem', category: 'Dania główne', minutes: 25, servings: 3,
    intro: 'Obiad w czasie, w którym gotuje się makaron.',
    ingredients: [['makaron', 300], ['kurczak', 400], ['szpinak', 150], ['czosnek', 2], ['smietanka', 200], ['parmezan', 40], ['oliwa', 1]],
    steps: [
      'Ugotuj makaron al dente. Zachowaj pół szklanki wody z gotowania.',
      'Pokrój kurczaka w kostkę i obsmaż na oliwie, aż się zrumieni i nie będzie surowy w środku.',
      'Dodaj czosnek i szpinak, smaż 2 minuty. Wlej śmietankę i wodę z makaronu.',
      'Wymieszaj z makaronem i posyp parmezanem.',
    ],
  },
  {
    id: 'szarlotka', title: 'Szarlotka na kruchym cieście', category: 'Desery', minutes: 90, servings: 12,
    intro: 'Najlepsza z kwaśnymi jabłkami, na przykład szarą renetą.',
    ingredients: [['maka', 400], ['maslo', 250], ['cukier', 150], ['jajko', 2], ['jablka', 1500], ['cynamon', 2]],
    steps: [
      'Zagnieć mąkę, masło, 100 g cukru i jajka. Podziel ciasto na pół i schłódź 30 minut.',
      'Zetrzyj jabłka na grubej tarce i duś z resztą cukru i cynamonem, aż odparuje sok.',
      'Wyłóż formę połową ciasta i podpiecz 15 minut w 180°C.',
      'Rozłóż jabłka, na wierzch zetrzyj resztę ciasta. Piecz 40 minut na złoto.',
    ],
  },
]

// Każdy przepis zajmuje rozkładówkę (2 strony); strona 1 to spis treści.
export const pageOf = (list, id) => list.findIndex((r) => r.id === id) * 2 + 2
