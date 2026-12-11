// Baza produktów. Wartości odżywcze są ORIENTACYJNE, na 100 g.
// unit = jednostka w przepisie, g = ile gramów waży jedna jednostka.
// [nazwa, jednostka, g, kcal, białko, tłuszcz, węglowodany, dział w sklepie]
const rows = {
  maka: ['mąka pszenna', 'g', 1, 350, 10, 1, 74, 'Produkty sypkie'],
  cukier: ['cukier', 'g', 1, 400, 0, 0, 100, 'Produkty sypkie'],
  makaron: ['makaron penne (suchy)', 'g', 1, 355, 12, 1.5, 72, 'Produkty sypkie'],
  cynamon: ['cynamon', 'łyżeczka', 3, 250, 4, 1, 55, 'Przyprawy i oleje'],
  oliwa: ['oliwa', 'łyżka', 10, 884, 0, 100, 0, 'Przyprawy i oleje'],
  bulion: ['bulion warzywny', 'ml', 1, 5, 0.3, 0.2, 0.6, 'Przyprawy i oleje'],
  mleko: ['mleko 2%', 'ml', 1.03, 50, 3.4, 2, 4.8, 'Nabiał i jajka'],
  jajko: ['jajka', 'szt.', 55, 143, 12.5, 9.7, 0.7, 'Nabiał i jajka'],
  twarog: ['twaróg półtłusty', 'g', 1, 133, 18.7, 4.7, 3.7, 'Nabiał i jajka'],
  maslo: ['masło', 'g', 1, 735, 0.7, 82, 0.7, 'Nabiał i jajka'],
  smietanka: ['śmietanka 30%', 'ml', 1, 290, 2.2, 30, 3.1, 'Nabiał i jajka'],
  parmezan: ['parmezan', 'g', 1, 400, 36, 28, 0.5, 'Nabiał i jajka'],
  kurczak: ['filet z kurczaka', 'g', 1, 110, 23, 1.5, 0, 'Mięso'],
  dynia: ['dynia hokkaido', 'g', 1, 30, 1.1, 0.2, 6, 'Warzywa i owoce'],
  marchew: ['marchew', 'szt.', 80, 35, 1, 0.2, 7, 'Warzywa i owoce'],
  cebula: ['cebula', 'szt.', 100, 37, 1.4, 0.3, 7, 'Warzywa i owoce'],
  czosnek: ['czosnek', 'ząbek', 5, 140, 6, 0.5, 30, 'Warzywa i owoce'],
  szpinak: ['szpinak świeży', 'g', 1, 23, 2.9, 0.4, 1.5, 'Warzywa i owoce'],
  jablka: ['jabłka', 'g', 1, 52, 0.3, 0.2, 12, 'Warzywa i owoce'],
}

export const products = Object.fromEntries(
  Object.entries(rows).map(([id, [name, unit, g, kcal, b, t, w, dept]]) => [
    id, { id, name, unit, g, kcal, b, t, w, dept },
  ]),
)
