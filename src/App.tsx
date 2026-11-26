import { useState } from 'react';
import { StoryIndex } from './components/StoryIndex';
import { StoryReader } from './components/StoryReader';
import book from './data/stories.json';
import type { BookData, Story } from './types';

const data = book as BookData;

const accents: Record<string, string> = {
  'el-ultimo-regalo': '#6d2026',
  elultimodiaenbogota: '#8a5a1d',
  trenesmanzanas: '#3e5c6b',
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
      accent={accents[selected.slug] ?? '#6d2026'}
      onBack={() => setSelected(null)}
    />
  );
}
