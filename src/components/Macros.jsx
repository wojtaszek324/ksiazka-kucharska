import { fmt } from '../nutrition.js'

export default function Macros({ values }) {
  return (
    <dl className="macros">
      <div><dt>Kalorie</dt><dd>{fmt(values.kcal)} kcal</dd></div>
      <div><dt>Białko</dt><dd>{fmt(values.b)} g</dd></div>
      <div><dt>Tłuszcz</dt><dd>{fmt(values.t)} g</dd></div>
      <div><dt>Węglowodany</dt><dd>{fmt(values.w)} g</dd></div>
    </dl>
  )
}
