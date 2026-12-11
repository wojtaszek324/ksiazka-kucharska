// Przepisy wbudowane w kod. Składnik = [id produktu z products.js, ilość na `servings` porcji].
// Przykładowe przepisy zostały usunięte; przepisy użytkownika są w data-ksiazki/ksiazka.json.
// Tu można dopisać przepisy wbudowane w kod (format jak w data-ksiazki).
export const recipes = []

// Każdy przepis zajmuje rozkładówkę (2 strony); strona 1 to spis treści.
export const pageOf = (list, id) => list.findIndex((r) => r.id === id) * 2 + 2
