interface Props {
  enabled: boolean;
  onToggle: () => void;
}

export function SnowToggle({ enabled, onToggle }: Props) {
  return (
    <button
      type="button"
      className={`snow-toggle${enabled ? ' is-on' : ''}`}
      aria-pressed={enabled}
      aria-label={enabled ? 'Desactivar nieve' : 'Activar nieve'}
      title={enabled ? 'Desactivar nieve' : 'Activar nieve'}
      onClick={onToggle}
    >
      <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" focusable="false">
        <g
          fill="none"
          stroke="currentColor"
          strokeWidth="1.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M12 2.5V21.5" />
          <path d="M3.8 7.25L20.2 16.75" />
          <path d="M20.2 7.25L3.8 16.75" />
          <path d="M12 6.2L9.6 4.4M12 6.2L14.4 4.4" />
          <path d="M12 17.8L9.6 19.6M12 17.8L14.4 19.6" />
          <path d="M6.9 9.4L4 9.1M6.9 9.4L6.4 6.6" />
          <path d="M17.1 14.6L20 14.9M17.1 14.6L17.6 17.4" />
          <path d="M17.1 9.4L20 9.1M17.1 9.4L17.6 6.6" />
          <path d="M6.9 14.6L4 14.9M6.9 14.6L6.4 17.4" />
        </g>
      </svg>
    </button>
  );
}
