export default function Stepper({ value, onChange, label }) {
  return (
    <span className="stepper" role="group" aria-label={label}>
      <button type="button" onClick={() => onChange(Math.max(1, value - 1))} aria-label="Mniej">−</button>
      <b>{value}</b>
      <button type="button" onClick={() => onChange(value + 1)} aria-label="Więcej">+</button>
    </span>
  )
}
