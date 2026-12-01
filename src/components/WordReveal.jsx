// Smooth editorial word-by-word fade-in reveal keyed by text identity.
// Respects prefers-reduced-motion via global CSS override.
export default function WordReveal({ text = '', staggerMs = 28, className = '', revealKey }) {
  const words = String(text).trim().split(/\s+/).filter(Boolean);

  return (
    <span className={`wrev ${className}`} key={revealKey ?? text}>
      {words.map((word, idx) => (
        <span
          key={`${idx}-${word}`}
          className="wrev__word"
          style={{ animationDelay: `${Math.min(idx, 24) * staggerMs}ms` }}
        >
          {word}
          {idx < words.length - 1 ? ' ' : ''}
        </span>
      ))}
    </span>
  );
}
