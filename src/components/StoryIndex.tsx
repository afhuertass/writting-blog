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
      <header className="index-header">
        <p className="eyebrow">{data.stories.length} cuentos</p>
        <h1>{data.title}</h1>
        <p className="author">{data.author}</p>
      </header>

      <ol className="story-list">
        {data.stories.map((story, index) => (
          <li key={story.slug}>
            <button type="button" className="story-row" onClick={() => onSelect(story)}>
              <span className="story-number">{String(index + 1).padStart(2, '0')}</span>
              <span className="story-name">{story.title}</span>
              <span className="story-meta">
                {story.paragraphs.length} párrafos · {readingMinutes(story)} min
              </span>
              <span className="story-arrow" aria-hidden="true">→</span>
            </button>
          </li>
        ))}
      </ol>
    </main>
  );
}
