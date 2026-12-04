export {
  PASSWORD_WORDS,
  SIMON_COLOR_LABELS,
  SIMON_MAP,
  SYMBOL_COLUMNS,
  SYMBOL_META,
} from './symbolData';

export function SymbolIcon({ id, className = 'w-8 h-8' }) {
  const common = {
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 2,
    strokeLinecap: 'round',
    strokeLinejoin: 'round',
    className,
    'aria-hidden': true,
  };

  switch (id) {
    case 'anchor':
      return (
        <svg {...common}>
          <circle cx="12" cy="5" r="2.2" />
          <path d="M12 7.2V21" />
          <path d="M7.5 11H16.5" />
          <path d="M5 14a7 7 0 0 0 14 0" />
        </svg>
      );
    case 'lightning':
      return (
        <svg {...common}>
          <path d="M13 2L4.5 13.5H11.5L10.5 22L19.5 10.5H12.5L13 2Z" />
        </svg>
      );
    case 'hourglass':
      return (
        <svg {...common}>
          <path d="M6 3H18" />
          <path d="M6 21H18" />
          <path d="M7.5 3v3.5a4.5 4.5 0 0 0 9 0V3" />
          <path d="M7.5 21v-3.5a4.5 4.5 0 0 1 9 0V21" />
        </svg>
      );
    case 'crescent':
      return (
        <svg {...common}>
          <path d="M19.5 14.5A8 8 0 0 1 9.5 4.5a7.5 7.5 0 1 0 10 10Z" />
        </svg>
      );
    case 'eye':
      return (
        <svg {...common}>
          <path d="M2 12s3.8-6.5 10-6.5S22 12 22 12s-3.8 6.5-10 6.5S2 12 2 12Z" />
          <circle cx="12" cy="12" r="2.8" />
        </svg>
      );
    case 'crown':
      return (
        <svg {...common}>
          <path d="M3 18h18l-1.5-9-4.5 4-3-6-3 6-4.5-4L3 18Z" />
          <path d="M4 21h16" />
        </svg>
      );
    case 'key':
      return (
        <svg {...common}>
          <circle cx="7.5" cy="12" r="3.8" />
          <path d="M11.3 12H21" />
          <path d="M17.5 12v3.5" />
          <path d="M20.5 12v2.5" />
        </svg>
      );
    case 'skull':
      return (
        <svg {...common}>
          <path d="M12 3a7 7 0 0 0-7 7c0 2.5 1.2 4.3 2.5 5.4V19a1.5 1.5 0 0 0 1.5 1.5h6A1.5 1.5 0 0 0 16.5 19v-3.6C17.8 14.3 19 12.5 19 10a7 7 0 0 0-7-7Z" />
          <circle cx="9.2" cy="10.5" r="1.2" fill="currentColor" />
          <circle cx="14.8" cy="10.5" r="1.2" fill="currentColor" />
          <path d="M10.5 17v3.5" />
          <path d="M13.5 17v3.5" />
        </svg>
      );
    case 'umbrella':
      return (
        <svg {...common}>
          <path d="M21 12a9 9 0 0 0-18 0h18Z" />
          <path d="M12 12v6.5a2.5 2.5 0 0 1-5 0" />
          <path d="M12 2v1" />
        </svg>
      );
    case 'diamond':
      return (
        <svg {...common}>
          <path d="M12 2.5L20.5 12L12 21.5L3.5 12L12 2.5Z" />
          <path d="M12 7.5L15.5 12L12 16.5L8.5 12L12 7.5Z" />
        </svg>
      );
    case 'paw':
      return (
        <svg {...common}>
          <circle cx="6.2" cy="8.2" r="1.4" />
          <circle cx="10.2" cy="5.8" r="1.4" />
          <circle cx="14.2" cy="5.8" r="1.4" />
          <circle cx="18" cy="8.2" r="1.4" />
          <path d="M12 11c-2.6 0-5 2.4-5 5.2 0 1.8 1.5 2.8 3 2.8.8 0 1.3-.3 2-.3s1.2.3 2 .3c1.5 0 3-1 3-2.8C17 13.4 14.6 11 12 11Z" />
        </svg>
      );
    case 'spiral':
      return (
        <svg {...common}>
          <path d="M12 12c0-1 .9-1.8 1.8-1.8 1.6 0 2.7 1.4 2.7 3 0 2.4-2 4.3-4.5 4.3-3.2 0-5.8-2.6-5.8-5.8 0-4.1 3.3-7.4 7.4-7.4 4.8 0 8.6 3.9 8.6 8.6" />
        </svg>
      );
    default:
      return null;
  }
}
