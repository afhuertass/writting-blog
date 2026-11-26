import { useCallback, useEffect, useRef, useState, type CSSProperties } from 'react';
import type { Story } from '../types';

export interface ReaderTheme {
  paper: string;
  glow: string;
  accent: string;
}

interface Props {
  story: Story;
  author: string;
  theme: ReaderTheme;
  onBack: () => void;
}

export function StoryReader({ story, author, theme, onBack }: Props) {
  const [index, setIndex] = useState(0);
  const [outgoing, setOutgoing] = useState<number | null>(null);
  const timer = useRef<number | null>(null);
  const reduced = useRef(window.matchMedia('(prefers-reduced-motion: reduce)').matches).current;
  const last = story.paragraphs.length - 1;

  const goTo = useCallback(
    (target: number) => {
      const next = Math.max(0, Math.min(target, last));
      if (next === index) return;
      if (timer.current !== null) window.clearTimeout(timer.current);
      if (reduced) {
        setOutgoing(null);
        setIndex(next);
        return;
      }
      setOutgoing(index);
      setIndex(next);
      timer.current = window.setTimeout(() => setOutgoing(null), 340);
    },
    [index, last, reduced],
  );

  const next = useCallback(() => goTo(index + 1), [goTo, index]);
  const prev = useCallback(() => goTo(index - 1), [goTo, index]);

  useEffect(() => {
    setIndex(0);
    setOutgoing(null);
  }, [story.slug]);

  useEffect(
    () => () => {
      if (timer.current !== null) window.clearTimeout(timer.current);
    },
    [],
  );

  useEffect(() => {
    const handleKey = (event: KeyboardEvent): void => {
      if (event.key === 'ArrowRight' || event.key === ' ') {
        event.preventDefault();
        next();
      } else if (event.key === 'ArrowLeft') {
        event.preventDefault();
        prev();
      } else if (event.key === 'Escape') {
        onBack();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [next, prev, onBack]);

  const progress = ((index + 1) / story.paragraphs.length) * 100;
  const style = {
    '--accent': theme.accent,
    '--paper': theme.paper,
    '--glow': theme.glow,
  } as CSSProperties;

  return (
    <main className="reader-page" style={style}>
      <header className="reader-header">
        <button type="button" className="back-button" onClick={onBack}>← Volver</button>
        <span className="reader-title">{story.title}</span>
        <span className="reader-author">{author}</span>
      </header>

      <div className="reader-progress" aria-hidden="true">
        <div className="reader-progress-fill" style={{ width: `${progress}%` }} />
      </div>

      <div className="reading-stage">
        {outgoing !== null && (
          <article className="reading-surface outgoing" aria-hidden="true">
            <p className="paragraph-label">
              {story.title} · {outgoing + 1}/{story.paragraphs.length}
            </p>
            <p className="paragraph-text">{story.paragraphs[outgoing]}</p>
          </article>
        )}
        <article className="reading-surface incoming" key={index}>
          <p className="paragraph-label">
            {story.title} · {index + 1}/{story.paragraphs.length}
          </p>
          <p className="paragraph-text">{story.paragraphs[index]}</p>
        </article>
      </div>

      <footer className="reader-controls">
        <button type="button" onClick={prev} disabled={index === 0}>Anterior</button>
        <span className="reader-counter">{index + 1} / {story.paragraphs.length}</span>
        {index === last ? (
          <button type="button" onClick={onBack}>Terminar</button>
        ) : (
          <button type="button" onClick={next}>Siguiente</button>
        )}
      </footer>
    </main>
  );
}
