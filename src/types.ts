export interface Story {
  slug: string;
  title: string;
  system?: string | null;
  anchor?: string | null;
  summary?: string | null;
  order?: number | null;
  paragraphs: string[];
}

export interface BookData {
  title: string;
  author: string;
  language: string;
  stories: Story[];
}
