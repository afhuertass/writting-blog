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
  ground: number;
  light: number;
}

export interface Waypoint {
  slug: string;
  paragraphIndex: number;
  position: [number, number, number];
}
