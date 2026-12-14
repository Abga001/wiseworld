import { useId } from 'react'
import ui from '../styles/ui.module.css'

/** A labelled input with an optional hint and error message. */
export default function FormField({ label, hint, error, as = 'input', children, ...inputProps }) {
  const id = useId()
  const hintId = hint ? `${id}-hint` : undefined
  const errorId = error ? `${id}-error` : undefined
  const Control = as
  return (
    <div className={ui.field}>
      <label htmlFor={id} className={ui.label}>
        {label}
      </label>
      {hint && (
        <span id={hintId} className={ui.hint}>
          {hint}
        </span>
      )}
      <Control
        id={id}
        className={`${ui.input} ${error ? ui.inputError : ''}`}
        aria-invalid={error ? 'true' : undefined}
        aria-describedby={[hintId, errorId].filter(Boolean).join(' ') || undefined}
        {...inputProps}
      >
        {children}
      </Control>
      {error && (
        <span id={errorId} className={ui.error}>
          {error}
        </span>
      )}
    </div>
  )
}
