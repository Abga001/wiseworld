// "Save to my tracker" button for opportunity pages. Adds the listing to the application tracker.
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { addFromOpportunity, isTracked } from './lib/tracker.js'
import ui from '../styles/ui.module.css'

export default function SaveToTracker({ item, className = '' }) {
  const [saved, setSaved] = useState(() => isTracked(item))
  if (saved) {
    return (
      <p className={className} role="status">
        ✓ In your <Link to="/tools/application-tracker">application tracker</Link>
      </p>
    )
  }
  return (
    <button type="button" className={`${ui.button} ${ui.secondary} ${ui.full} ${className}`} onClick={() => { addFromOpportunity(item); setSaved(true) }}>
      Save to my tracker
    </button>
  )
}
