import { useCallback, useEffect, useState, type CSSProperties } from 'react';
import type { Story } from '../types';

interface Props {
  story: Story;
  author: string;
  accent: string;
  onBack: () => void;
}

export function StoryReader({ story, author, accent, onBack }: Props) {
  const [index, setIndex] = useState(0);
  const last = story.paragraphs.length - 1;

  const next = useCallback(() => {
    setIndex((current) => (current >= last ? current : current + 1));
  }, [last]);

  const prev = useCallback(() => {
    setIndex((current) => (current <= 0 ? current : current - 1));
  }, []);

  useEffect(() => {
    setIndex(0);
  }, [story.slug]);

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

  return (
    <main className="reader-page" style={{ '--accent': accent } as CSSProperties}>
      <header className="reader-header">
        <button type="button" className="back-button" onClick={onBack}>← Volver</button>
        <span className="reader-title">{story.title}</span>
        <span className="reader-author">{author}</span>
      </header>

      <div className="reader-progress" aria-hidden="true">
        <div className="reader-progress-fill" style={{ width: `${progress}%` }} />
      </div>

      <article className="reading-surface" key={index}>
        <p className="paragraph-label">
          {story.title} · {index + 1}/{story.paragraphs.length}
        </p>
        <p className="paragraph-text">{story.paragraphs[index]}</p>
      </article>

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
