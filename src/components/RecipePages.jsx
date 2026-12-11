// Treść przepisu: lewa strona (składniki) i prawa strona (przygotowanie).
// Ten sam kod służy do książki, widoku jednej strony i wydruku.
import { products } from '../data/products.js'
import { amountLabel, perServing, sumMacros, unknownNutrition } from '../nutrition.js'
import Macros from './Macros.jsx'

export function LeftContent({ recipe }) {
  return (
    <>
      <p className="category">{recipe.category}</p>
      <h1>{recipe.title}</h1>
      {recipe.intro && <p className="intro">{recipe.intro}</p>}
      <p className="meta">{recipe.minutes ? `${recipe.minutes} min, ` : ''}porcje: {recipe.servings}</p>
      <h2>Składniki</h2>
      <ul className="ingredients">
        {recipe.ingredients.map(([id, amount]) => (
          <li key={id}><span>{amountLabel(id, amount)}</span><span>{products[id].name}</span></li>
        ))}
      </ul>
    </>
  )
}

export function RightContent({ recipe }) {
  const unknown = unknownNutrition(recipe.ingredients)
  return (
    <>
      <h2>Przygotowanie</h2>
      <ol className="steps">{recipe.steps.map((s, i) => <li key={i}>{s}</li>)}</ol>
      <div className="page-foot">
        <h2>W jednej porcji</h2>
        <Macros values={perServing(sumMacros(recipe.ingredients), recipe.servings)} />
        {unknown.length > 0 && <p className="hint left">Bez danych o: {unknown.join(', ')}.</p>}
      </div>
    </>
  )
}
