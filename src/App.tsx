import { useState } from 'react';
import { StoryIndex } from './components/StoryIndex';
import { StoryReader } from './components/StoryReader';
import book from './data/stories.json';
import type { BookData, Story } from './types';

const data = book as BookData;

interface ReaderTheme {
  paper: string;
  glow: string;
  accent: string;
}

const themes: Record<string, ReaderTheme> = {
  'el-ultimo-regalo': {
    paper: '#f0e7e5',
    glow: 'rgba(120, 35, 45, 0.16)',
    accent: '#6d2026',
  },
  elultimodiaenbogota: {
    paper: '#f3e7d9',
    glow: 'rgba(190, 120, 45, 0.18)',
    accent: '#8a5a1d',
  },
  trenesmanzanas: {
    paper: '#e9eef1',
    glow: 'rgba(72, 105, 126, 0.18)',
    accent: '#3e5c6b',
  },
};

export default function App() {
  const [selected, setSelected] = useState<Story | null>(null);

  if (!selected) {
    return <StoryIndex data={data} onSelect={setSelected} />;
  }

  return (
    <StoryReader
      story={selected}
      author={data.author}
      theme={themes[selected.slug] ?? themes['el-ultimo-regalo']}
      onBack={() => setSelected(null)}
    />
  );
}
