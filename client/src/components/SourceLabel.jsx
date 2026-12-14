// Credits the job source on every listing. Adzuna's terms require each advert to
// show "Jobs by Adzuna" linking to adzuna.co.uk (with their logo once you add it:
// save it as client/public/adzuna-logo.png from Adzuna's press page).
import { useState } from 'react'

export default function SourceLabel({ source, className = '' }) {
  const [logoOk, setLogoOk] = useState(true)
  if (!source?.name) return null

  if (source.name === 'adzuna') {
    return (
      <span className={`caps ${className}`} style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 11 }}>
        <a href="https://www.adzuna.co.uk" target="_blank" rel="noopener noreferrer">
          Jobs
        </a>
        by
        <a href="https://www.adzuna.co.uk" target="_blank" rel="noopener noreferrer" style={{ display: 'inline-flex' }}>
          {logoOk ? (
            <img src="/adzuna-logo.png" alt="Adzuna" height="14" onError={() => setLogoOk(false)} />
          ) : (
            'Adzuna'
          )}
        </a>
      </span>
    )
  }

  if (source.name === 'reed') {
    return (
      <span className={`caps ${className}`} style={{ fontSize: 11 }}>
        Source:{' '}
        <a href="https://www.reed.co.uk" target="_blank" rel="noopener noreferrer">
          reed.co.uk
        </a>
      </span>
    )
  }

  if (source.name === 'nhs') {
    return (
      <span className={`caps ${className}`} style={{ fontSize: 11 }}>
        Source: NHS Jobs
      </span>
    )
  }
  return null
}
