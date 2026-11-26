export interface Story {
  slug: string;
  title: string;
  paragraphs: string[];
}

export interface BookData {
  title: string;
  author: string;
  language: string;
  stories: Story[];
}

export interface Theme {
  background: number;
  fog: number;
  accent: number;
  particle: number;
  particleSize: number;
  drift: number;
  motifHeight: number;
  motifRatio: number;
}
