/**
 * Custom architectural vector icons matching the HostelFix Phase 3/4 Figma dashboard cards
 * across Student, Technician, Warden, and Administrator workspaces.
 * Uses `currentColor` and `evenodd` cutouts so Light & Dark themes stay sharp and accessible.
 */

export function StudentReportIcon({ size = 76 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" fill="none" aria-hidden="true">
      {/* Document body with top-right cut corner */}
      <path
        d="M23 9C20.2386 9 18 11.2386 18 14V34.2C19.85 33.43 21.88 33 24 33C32.2843 33 39 39.7157 39 48C39 50.12 38.57 52.15 37.8 54H47C49.7614 54 52 51.7614 52 49V20L41 9H23Z"
        fill="currentColor"
      />
      {/* Bottom-left overlapping + badge with evenodd cutout */}
      <path
        fillRule="evenodd"
        clipRule="evenodd"
        d="M24 35C16.8203 35 11 40.8203 11 48C11 55.1797 16.8203 61 24 61C31.1797 61 37 55.1797 37 48C37 40.8203 31.1797 35 24 35ZM26 42C26 40.8954 25.1046 40 24 40C22.8954 40 22 40.8954 22 42V46H18C16.8954 46 16 46.8954 16 48C16 49.1046 16.8954 50 18 50H22V54C22 55.1046 22.8954 56 24 56C25.1046 56 26 55.1046 26 54V50H30C31.1046 50 32 49.1046 32 48C32 46.8954 31.1046 46 30 46H26V42Z"
        fill="currentColor"
      />
    </svg>
  );
}

export function StudentOverviewIcon({ size = 76 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" fill="none" aria-hidden="true">
      {/* Row 1 checkbox + 2 bars */}
      <rect x="12" y="14" width="15" height="15" rx="3.5" stroke="currentColor" strokeWidth="4.2" />
      <line x1="34" y1="18" x2="52" y2="18" stroke="currentColor" strokeWidth="4.2" strokeLinecap="round" />
      <line x1="34" y1="26" x2="52" y2="26" stroke="currentColor" strokeWidth="4.2" strokeLinecap="round" />
      {/* Row 2 checkbox + 2 bars */}
      <rect x="12" y="36" width="15" height="15" rx="3.5" stroke="currentColor" strokeWidth="4.2" />
      <line x1="34" y1="40" x2="52" y2="40" stroke="currentColor" strokeWidth="4.2" strokeLinecap="round" />
      <line x1="34" y1="48" x2="52" y2="48" stroke="currentColor" strokeWidth="4.2" strokeLinecap="round" />
    </svg>
  );
}

export function StudentHelpIcon({ size = 76 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" fill="none" aria-hidden="true">
      {/* Solid filled circle with centered ? cutout */}
      <path
        fillRule="evenodd"
        clipRule="evenodd"
        d="M32 8C18.7452 8 8 18.7452 8 32C8 45.2548 18.7452 56 32 56C45.2548 56 56 45.2548 56 32C56 18.7452 45.2548 8 32 8ZM32 18.5C27.2 18.5 23.8 21.5 23.4 25.8C23.3 27 24.2 28 25.4 28C26.5 28 27.4 27.2 27.6 26.1C27.9 23.9 29.6 22.5 32 22.5C34.5 22.5 36.2 23.9 36.2 25.9C36.2 27.7 35 28.8 32.8 30.2C30.3 31.8 29.4 33.4 29.5 36.3V37.2C29.5 38.4 30.5 39.4 31.7 39.4C32.9 39.4 33.9 38.4 33.9 37.2V36.4C33.9 34.7 34.5 33.8 36.6 32.5C39.2 30.8 40.8 28.8 40.8 25.7C40.8 21.4 37.1 18.5 32 18.5ZM31.7 42.3C30.1 42.3 28.8 43.6 28.8 45.2C28.8 46.8 30.1 48.1 31.7 48.1C33.3 48.1 34.6 46.8 34.6 45.2C34.6 43.6 33.3 42.3 31.7 42.3Z"
        fill="currentColor"
      />
    </svg>
  );
}

export function ClipboardListSolidIcon({ size = 76 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" fill="none" aria-hidden="true">
      {/* Top clipboard clip */}
      <rect x="24" y="7" width="16" height="8" rx="3" fill="currentColor" />
      {/* Board with 3 bullet-dot + bar cutouts */}
      <path
        fillRule="evenodd"
        clipRule="evenodd"
        d="M19 11C15.6863 11 13 13.6863 13 17V50C13 53.3137 15.6863 56 19 56H45C48.3137 56 51 53.3137 51 50V17C51 13.6863 48.3137 11 45 11H42V15C42 16.6569 40.6569 18 39 18H25C23.3431 18 22 16.6569 22 15V11H19ZM21.5 28C22.8807 28 24 26.8807 24 25.5C24 24.1193 22.8807 23 21.5 23C20.1193 23 19 24.1193 19 25.5C19 26.8807 20.1193 28 21.5 28ZM28 23.7C27.0059 23.7 26.2 24.5059 26.2 25.5C26.2 26.4941 27.0059 27.3 28 27.3H43C43.9941 27.3 44.8 26.4941 44.8 25.5C44.8 24.5059 43.9941 23.7 43 23.7H28ZM21.5 37C22.8807 37 24 35.8807 24 34.5C24 33.1193 22.8807 32 21.5 32C20.1193 32 19 33.1193 19 34.5C19 35.8807 20.1193 37 21.5 37ZM28 32.7C27.0059 32.7 26.2 33.5059 26.2 34.5C26.2 35.4941 27.0059 36.3 28 36.3H43C43.9941 36.3 44.8 35.4941 44.8 34.5C44.8 33.5059 43.9941 32.7 43 32.7H28ZM21.5 46C22.8807 46 24 44.8807 24 43.5C24 42.1193 22.8807 41 21.5 41C20.1193 41 19 42.1193 19 43.5C19 44.8807 20.1193 46 21.5 46ZM28 41.7C27.0059 41.7 26.2 42.5059 26.2 43.5C26.2 44.4941 27.0059 45.3 28 45.3H43C43.9941 45.3 44.8 44.4941 44.8 43.5C44.8 42.5059 43.9941 41.7 43 41.7H28Z"
        fill="currentColor"
      />
    </svg>
  );
}

export function TechInProgressIcon({ size = 76 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" fill="none" aria-hidden="true">
      {/* Outer ring */}
      <circle cx="32" cy="32" r="22" stroke="currentColor" strokeWidth="4.5" />
      {/* Filled 135-degree active wedge from 12 o'clock clockwise to 4:30 */}
      <path d="M32 32V10A22 22 0 0 1 47.556 47.556L32 32Z" fill="currentColor" />
    </svg>
  );
}

export function TechAvailabilityIcon({ size = 76 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" fill="none" aria-hidden="true">
      {/* Solid filled clock circle with cut-out clock hands (12:00 to center to ~4:30) */}
      <path
        fillRule="evenodd"
        clipRule="evenodd"
        d="M32 8C18.7452 8 8 18.7452 8 32C8 45.2548 18.7452 56 32 56C45.2548 56 56 45.2548 56 32C56 18.7452 45.2548 8 32 8ZM34 19C34 17.8954 33.1046 17 32 17C30.8954 17 30 17.8954 30 19V32C30 32.5304 30.2107 33.0391 30.5858 33.4142L38.5858 41.4142C39.3668 42.1953 40.6332 42.1953 41.4142 41.4142C42.1953 40.6332 42.1953 39.3668 41.4142 38.5858L34 31.1716V19Z"
        fill="currentColor"
      />
    </svg>
  );
}

export function WardenReportedIcon({ size = 76 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" fill="none" aria-hidden="true">
      {/* Outlined list card clipped around bottom-right warning triangle */}
      <path
        d="M27 50H14C11.7909 50 10 48.2091 10 46V14C10 11.7909 11.7909 10 14 10H40C42.2091 10 44 11.7909 44 14V25"
        stroke="currentColor"
        strokeWidth="3.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* Bullets + lines */}
      <circle cx="18.5" cy="20" r="2.2" fill="currentColor" />
      <line x1="25" y1="20" x2="36" y2="20" stroke="currentColor" strokeWidth="3.8" strokeLinecap="round" />
      <circle cx="18.5" cy="29.5" r="2.2" fill="currentColor" />
      <line x1="25" y1="29.5" x2="33" y2="29.5" stroke="currentColor" strokeWidth="3.8" strokeLinecap="round" />
      <circle cx="18.5" cy="39" r="2.2" fill="currentColor" />
      <line x1="25" y1="39" x2="29" y2="39" stroke="currentColor" strokeWidth="3.8" strokeLinecap="round" />
      {/* Warning triangle at bottom-right */}
      <path
        d="M42.26 28.4C43.04 27.05 44.96 27.05 45.74 28.4L56.86 47.65C57.63 48.99 56.67 50.65 55.12 50.65H32.88C31.33 50.65 30.37 48.99 31.14 47.65L42.26 28.4Z"
        stroke="currentColor"
        strokeWidth="3.8"
        strokeLinejoin="round"
      />
      <line x1="44" y1="36.2" x2="44" y2="42.4" stroke="currentColor" strokeWidth="3.6" strokeLinecap="round" />
      <circle cx="44" cy="46.2" r="1.9" fill="currentColor" />
    </svg>
  );
}

export function WardenFixedIcon({ size = 76 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" fill="none" aria-hidden="true">
      {/* Top clipboard clip */}
      <rect x="24" y="7" width="16" height="8" rx="3" fill="currentColor" />
      {/* Solid clipboard with 2 checkmark + bar rows cut out */}
      <path
        fillRule="evenodd"
        clipRule="evenodd"
        d="M19 11C15.6863 11 13 13.6863 13 17V50C13 53.3137 15.6863 56 19 56H45C48.3137 56 51 53.3137 51 50V17C51 13.6863 48.3137 11 45 11H42V15C42 16.6569 40.6569 18 39 18H25C23.3431 18 22 16.6569 22 15V11H19ZM29.3 25.1C29.9 25.7 29.9 26.7 29.3 27.3L24.1 32.5C23.5 33.1 22.5 33.1 21.9 32.5L19.4 30C18.8 29.4 18.8 28.4 19.4 27.8C20 27.2 21 27.2 21.6 27.8L23 29.2L27.1 25.1C27.7 24.5 28.7 24.5 29.3 25.1ZM34 27.2C33.0059 27.2 32.2 28.0059 32.2 29C32.2 29.9941 33.0059 30.8 34 30.8H43.5C44.4941 30.8 45.3 29.9941 45.3 29C45.3 28.0059 44.4941 27.2 43.5 27.2H34ZM29.3 37.6C29.9 38.2 29.9 39.2 29.3 39.8L24.1 45C23.5 45.6 22.5 45.6 21.9 45L19.4 42.5C18.8 41.9 18.8 40.9 19.4 40.3C20 39.7 21 39.7 21.6 40.3L23 41.7L27.1 37.6C27.7 37 28.7 37 29.3 37.6ZM34 39.7C33.0059 39.7 32.2 40.5059 32.2 41.5C32.2 42.4941 33.0059 43.3 34 43.3H43.5C44.4941 43.3 45.3 42.4941 45.3 41.5C45.3 40.5059 44.4941 39.7 43.5 39.7H34Z"
        fill="currentColor"
      />
    </svg>
  );
}

export function AdminStructureIcon({ size = 76 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" fill="none" aria-hidden="true">
      {/* Tall left building + attached shorter right building with window/door cutouts */}
      <path
        fillRule="evenodd"
        clipRule="evenodd"
        d="M15 9C12.7909 9 11 10.7909 11 13V53C11 54.1046 11.8954 55 13 55H21V47H27V55H51C52.1046 55 53 54.1046 53 53V22C53 19.7909 51.2091 18 49 18H37V13C37 10.7909 35.2091 9 33 9H15ZM17 15H22V20H17V15ZM26 15H31V20H26V15ZM17 24H22V29H17V24ZM26 24H31V29H26V24ZM17 33H22V38H17V33ZM26 33H31V38H26V33ZM38 25H43V30H38V25ZM45 25H49V30H45V25ZM38 34H43V39H38V34ZM45 34H49V39H45V34ZM38 43H43V48H38V43ZM45 43H49V48H45V43Z"
        fill="currentColor"
      />
    </svg>
  );
}

export function AdminOccupancyIcon({ size = 76 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" fill="none" aria-hidden="true">
      {/* Architectural side-view bed matching Figma Occupancy card */}
      <path
        d="M10 16V48M54 34V48M10 41H54M10 34H49C51.7614 34 54 36.2386 54 39V41"
        stroke="currentColor"
        strokeWidth="3.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* Pillow / mattress top contour */}
      <path
        d="M10 29H22C25.3137 29 28 31.6863 28 34"
        stroke="currentColor"
        strokeWidth="3.8"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function AdminStaffAccessIcon({ size = 76 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" fill="none" aria-hidden="true">
      {/* Left person */}
      <circle cx="17.5" cy="21" r="5" fill="currentColor" />
      <path d="M9 36C9 31.5 12.6 28 17.5 28C19.8 28 21.8 28.8 23.3 30.1C21.6 32.1 20.5 34.8 20.5 38V39H9V36Z" fill="currentColor" />
      {/* Right person */}
      <circle cx="46.5" cy="21" r="5" fill="currentColor" />
      <path d="M40.7 30.1C42.2 28.8 44.2 28 46.5 28C51.4 28 55 31.5 55 36V39H43.5V38C43.5 34.8 42.4 32.1 40.7 30.1Z" fill="currentColor" />
      {/* Center person */}
      <circle cx="32" cy="17.5" r="6" fill="currentColor" />
      <path d="M22.5 36.5C22.5 30.7 26.7 26.5 32 26.5C37.3 26.5 41.5 30.7 41.5 36.5V39H22.5V36.5Z" fill="currentColor" />
      {/* Overlapping foreground ID badge card */}
      <path
        fillRule="evenodd"
        clipRule="evenodd"
        d="M27 33C24.7909 33 23 34.7909 23 37V50C23 52.2091 24.7909 54 27 54H45C47.2091 54 49 52.2091 49 50V37C49 34.7909 47.2091 33 45 33H40V36H32V33H27ZM30 42C28.8954 42 28 42.8954 28 44C28 45.1046 28.8954 46 30 46H42C43.1046 46 44 45.1046 44 44C44 42.8954 43.1046 42 42 42H30Z"
        fill="currentColor"
      />
    </svg>
  );
}
