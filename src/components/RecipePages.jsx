// Treść przepisu: lewa strona (składniki) i prawa strona (przygotowanie).
// Ten sam kod służy do książki, widoku jednej strony i wydruku.
import { products } from '../data/products.js'
import { amountLabel, fmt, hasRange, perServing, sumMacros, unknownNutrition } from '../nutrition.js'
import Macros from './Macros.jsx'
import { groupsOf } from '../recipeForm.js'

export function LeftContent({ recipe }) {
  return (
    <>
      <p className="category">{recipe.category}</p>
      <h1>{recipe.title}</h1>
      {recipe.intro && <p className="intro">{recipe.intro}</p>}
      <p className="meta">{[recipe.minutes && `${recipe.minutes} min`, recipe.servings && `porcje: ${fmt(recipe.servings, 2)}`].filter(Boolean).join(', ')}</p>
      <h2>Składniki</h2>
      {groupsOf(recipe).map((g, gi) => (
        <div key={gi} className="ing-group">
          {g.name && <h3>{g.name}</h3>}
          <ul className="ingredients">
            {g.items.map(([id, amount, max], i) => (
              <li key={i}><span>{amountLabel(id, amount, max)}</span><span>{products[id].name}</span></li>
            ))}
          </ul>
        </div>
      ))}
    </>
  )
}

export function RightContent({ recipe }) {
  const unknown = unknownNutrition(recipe.ingredients)
  const scaled = recipe.factor && recipe.factor !== 1
  return (
    <>
      <h2>Przygotowanie</h2>
      {recipe.numbered === false
        ? <ul className="steps plain">{recipe.steps.map((s, i) => <li key={i}>{s}</li>)}</ul>
        : <ol className="steps">{recipe.steps.map((s, i) => <li key={i}>{s}</li>)}</ol>}
      <div className="page-foot">
        <h2>{recipe.servings ? 'W jednej porcji' : 'W całym przepisie'}</h2>
        {recipe.ingredients.some(([, amount, max]) => amount > 0 || max > 0)
          ? <Macros values={perServing(sumMacros(recipe.ingredients), recipe.servings || 1)} />
          : <p className="hint left">Przepis nie podaje ilości, więc nie da się policzyć kalorii.</p>}
        {scaled && <p className="hint left">Składniki przeliczone ×{fmt(recipe.factor, 2)}. Ilości w opisie przygotowania zostały bez zmian.</p>}
        {hasRange(recipe.ingredients) && <p className="hint left">Przy ilościach typu 6–10 liczona jest wartość środkowa.</p>}
        {unknown.length > 0 && <p className="hint left">Bez danych o: {unknown.join(', ')}.</p>}
      </div>
    </>
  )
}
