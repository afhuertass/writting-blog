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
