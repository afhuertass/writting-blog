import { useEffect } from 'react';
import type { BookData, Story } from '../types';

interface Props {
  data: BookData;
  onSelect: (story: Story) => void;
}

function readingMinutes(story: Story): number {
  const words = story.paragraphs.join(' ').split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.round(words / 180));
}

export function StoryIndex({ data, onSelect }: Props) {
  useEffect(() => {
    const handleKey = (event: KeyboardEvent): void => {
      const index = Number(event.key) - 1;
      if (index >= 0 && index < data.stories.length) onSelect(data.stories[index]);
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [data.stories, onSelect]);

  return (
    <main className="index-page">
      <header className="masthead">
        <h1>{data.title}</h1>
        <p className="masthead-author">{data.author}</p>
        <p className="masthead-meta">Nº 1 · {data.stories.length} cuentos · Archivo 2026</p>
        <p className="issue-note">
          {data.stories.length} relatos entre estaciones, naves y bares: cartas que no llegan,
          ciclos que se repiten y despedidas que nadie pronuncia del todo.
        </p>
      </header>

      <section className="contents">
        <div className="contents-heading">
          <h2>Índice</h2>
          <span>Pulsa 1–{data.stories.length} para abrir</span>
        </div>
        <ol className="toc-list">
          {data.stories.map((story, index) => (
            <li key={story.slug}>
              <button type="button" className="toc-row" onClick={() => onSelect(story)}>
                <img className="toc-plate" src={`/motifs/${story.slug}.svg`} alt="" />
                <div className="toc-body">
                  <span className="toc-number">{String(index + 1).padStart(2, '0')}</span>
                  <span className="toc-title">{story.title}</span>
                  <span className="toc-tags">
                    {story.system ? `Sistema ${story.system}` : 'Cuento'}
                    {story.anchor ? ` · Ancla ${story.anchor}` : ''}
                  </span>
                  <span className="toc-summary">{story.summary ?? ''}</span>
                  <span className="toc-meta">{readingMinutes(story)} min de lectura</span>
                </div>
                <span className="toc-arrow" aria-hidden="true">→</span>
              </button>
            </li>
          ))}
        </ol>
      </section>

      <footer className="issue-footer">
        <span>{data.author}</span>
        <span>Archivo de ficción · 2026</span>
      </footer>
    </main>
  );
}
