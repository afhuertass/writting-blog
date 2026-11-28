import { useState } from 'react';
import { StoryIndex } from './components/StoryIndex';
import { StoryReader, type ReaderTheme } from './components/StoryReader';
import book from './data/stories.json';
import type { BookData, Story } from './types';

const data = book as BookData;
const stories = [...data.stories].sort(
  (a, b) => (a.order ?? 999) - (b.order ?? 999) || a.title.localeCompare(b.title, 'es'),
);
const orderedBook: BookData = { ...data, stories };

const accents: Record<string, ReaderTheme> = {
  'el-ultimo-regalo': {
    paper: '#f2e5e3',
    glow: 'rgba(120, 35, 45, 0.24)',
    accent: '#6d2026',
  },
  elultimodiaenbogota: {
    paper: '#f4e6d5',
    glow: 'rgba(190, 120, 45, 0.26)',
    accent: '#8a5a1d',
  },
  trenesmanzanas: {
    paper: '#e8eef1',
    glow: 'rgba(72, 105, 126, 0.28)',
    accent: '#3e5c6b',
  },
};

export default function App() {
  const [selected, setSelected] = useState<Story | null>(null);

  if (!selected) {
    return <StoryIndex data={orderedBook} onSelect={setSelected} />;
  }

  const index = stories.findIndex((story) => story.slug === selected.slug);
  const nextStory = stories[index + 1] ?? null;
  const theme: ReaderTheme = accents[selected.slug] ?? {
    paper: '#f4efe6',
    glow: 'rgba(109, 32, 38, 0.16)',
    accent: '#6d2026',
  };

  return (
    <StoryReader
      story={selected}
      author={data.author}
      theme={theme}
      nextStory={nextStory}
      onBack={() => setSelected(null)}
      onNext={() => nextStory && setSelected(nextStory)}
    />
  );
}
