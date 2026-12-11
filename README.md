# Książka kucharska

Aplikacja React + Vite.

## Uruchomienie

1. Otwórz ten folder w Antigravity (File → Open Folder).
2. W terminalu wpisz `npm install`, a potem `npm run dev`.
3. Otwórz adres, który pojawi się w terminalu.

## Gdzie co jest

| Co | Plik |
|---|---|
| Przykładowe przepisy | `src/data/recipes.js` |
| Twoje przepisy i dane | `data-ksiazki/ksiazka.json` |
| Zapis danych | `server/` |
| Produkty i wartości odżywcze | `src/data/products.js` |
| Kolory, kroje, wydruk | `src/styles.css` |
| Kategorie i podkategorie | `src/useCategories.js` |
| Ekrany | `src/views/` |
| Układ strony przepisu | `src/components/RecipePages.jsx` |

## Przepisy ze zdjęć

1. Dodaj zdjęcie do rozmowy z agentem w Antigravity (albo wrzuć je do folderu `zdjecia/`).
2. Napisz: „Dodaj ten przepis do książki”.
3. Sprawdź przepis w książce. Błędy poprawisz przyciskiem **Edytuj**.

## Strona na telefon (GitHub Pages)

Strona działa bez laptopa, a po pierwszym otwarciu także bez internetu. Przepisy są na niej tylko do czytania.

- Wysłanie zmian na stronę: `npm run publikuj`
- Dodanie do iPhone'a: otwórz stronę w Safari i wybierz **Udostępnij → Do ekranu początkowego**.

Strona i całe repozytorium są publiczne. Usunięty przepis znika ze strony, ale zostaje w historii na GitHubie.

Podgląd na telefonie w domowej sieci, z edycją, bez publikowania: `npm run telefon`, potem adres z wiersza **Network**.

## Twoje dane

Przepisy, kategorie i lista zakupów są w `data-ksiazki/ksiazka.json`.
Kopia zapasowa całej książki to po prostu kopia tego folderu.

## Następne etapy

- Wydruk całej książki
