import { useEffect, useState } from 'react';
import { SnowLayer } from './components/SnowLayer';
import { SnowToggle } from './components/SnowToggle';
import { StoryIndex } from './components/StoryIndex';
import { StoryReader, type ReaderTheme } from './components/StoryReader';
import { sceneForSlug } from './scenes';
import book from './data/stories.json';
import type { BookData, Story } from './types';

const data = book as BookData;
const stories = [...data.stories].sort(
  (a, b) => (a.order ?? 999) - (b.order ?? 999) || a.title.localeCompare(b.title, 'es'),
);
const orderedBook: BookData = { ...data, stories };

const accents: Record<string, ReaderTheme> = {
  'el-ultimo-regalo': { paper: '#f2e5e3', glow: 'rgba(120, 35, 45, 0.24)', accent: '#6d2026' },
  elultimodiaenbogota: { paper: '#f4e6d5', glow: 'rgba(190, 120, 45, 0.26)', accent: '#8a5a1d' },
  trenesmanzanas: { paper: '#e8eef1', glow: 'rgba(72, 105, 126, 0.28)', accent: '#3e5c6b' },
};

const defaultTheme: ReaderTheme = {
  paper: '#f4efe6',
  glow: 'rgba(109, 32, 38, 0.16)',
  accent: '#6d2026',
};

function storyFromPath(): Story | null {
  const match = window.location.pathname.match(/^\/cuento\/([^/]+)\/?$/);
  if (!match) return null;
  return stories.find((story) => story.slug === match[1]) ?? null;
}

export default function App() {
  const [selected, setSelected] = useState<Story | null>(() => storyFromPath());
  const [snow, setSnow] = useState(false);

  useEffect(() => {
    const handlePopState = (): void => setSelected(storyFromPath());
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  const openStory = (story: Story): void => {
    window.history.pushState({}, '', `/cuento/${story.slug}`);
    setSelected(story);
  };

  const goIndex = (): void => {
    window.history.pushState({}, '', '/');
    setSelected(null);
  };

  const index = selected ? stories.findIndex((story) => story.slug === selected.slug) : -1;
  const nextStory = selected ? stories[index + 1] ?? null : null;
  const theme: ReaderTheme = selected ? accents[selected.slug] ?? defaultTheme : defaultTheme;

  return (
    <>
      {snow && <SnowLayer scene={sceneForSlug(selected?.slug ?? null)} />}
      <SnowToggle enabled={snow} onToggle={() => setSnow((current) => !current)} />
      {!selected ? (
        <StoryIndex data={orderedBook} onSelect={openStory} />
      ) : (
        <StoryReader
          story={selected}
          author={data.author}
          theme={theme}
          nextStory={nextStory}
          onBack={goIndex}
          onNext={() => nextStory && openStory(nextStory)}
        />
      )}
    </>
  );
}
