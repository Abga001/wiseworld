import { APP_NAME } from '../config'

/** The WW globe mark, used for the favicon and app icon. */
export function LogoMark({ size = 28 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 100 100" aria-hidden="true">
      <circle cx="50" cy="50" r="48" fill="#000000" />
      <polyline
        points="16,40 25,68 33,48 41,68 50,40 59,68 67,48 75,68 84,40"
        fill="none"
        stroke="#FFFFFF"
        strokeWidth="8"
        strokeLinecap="square"
      />
    </svg>
  )
}

/** Bold, wide uppercase wordmark. */
export default function Logo({ size = 30 }) {
  return (
    <span
      style={{
        fontFamily: 'var(--font-display)',
        fontWeight: 800,
        fontStretch: '125%',
        fontSize: size,
        letterSpacing: '0.04em',
        lineHeight: 1,
        textTransform: 'uppercase',
        color: 'var(--ink)',
        whiteSpace: 'nowrap',
      }}
    >
      {APP_NAME}
    </span>
  )
}
