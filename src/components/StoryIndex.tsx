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
  return (
    <main className="index-page">
      <header className="masthead">
        <p className="issue-label">Nº 1 · {data.stories.length} cuentos</p>
        <h1>{data.title}</h1>
        <p className="masthead-author">{data.author}</p>
        <p className="issue-note">
          Relatos de tránsito, memoria y vacío cósmico. Una edición para leer despacio.
        </p>
      </header>

      <section className="contents">
        <div className="contents-heading">
          <h2>Índice</h2>
          <span>Edición 01</span>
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
        <span>Archivo de ficción · Edición 01</span>
      </footer>
    </main>
  );
}
