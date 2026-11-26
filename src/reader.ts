import type { BookData } from './types';

function el<T extends HTMLElement>(id: string): T {
  const node = document.getElementById(id);
  if (!node) throw new Error(`missing #${id}`);
  return node as T;
}

export class Reader {
  private storyIndex = 0;
  private paragraphIndex = 0;
  private started = false;
  private readonly reduced: boolean;

  constructor(
    private readonly data: BookData,
    private readonly onProgress: (progress: number) => void,
    reduced: boolean,
  ) {
    this.reduced = reduced;
    this.bind();
    this.render();
  }

  begin(): void {
    this.started = true;
    el('intro').hidden = true;
    el('story-panel').hidden = false;
    this.render();
  }

  next(): void {
    if (this.reduced) return;
    if (!this.started) {
      this.begin();
      return;
    }
    const story = this.data.stories[this.storyIndex];
    if (this.paragraphIndex < story.paragraphs.length - 1) {
      this.paragraphIndex += 1;
    } else if (this.storyIndex < this.data.stories.length - 1) {
      this.storyIndex += 1;
      this.paragraphIndex = 0;
    }
    this.render();
  }

  prev(): void {
    if (this.reduced) return;
    if (this.paragraphIndex > 0) {
      this.paragraphIndex -= 1;
    } else if (this.storyIndex > 0) {
      this.storyIndex -= 1;
      this.paragraphIndex = this.data.stories[this.storyIndex].paragraphs.length - 1;
    }
    this.render();
  }

  gotoStory(index: number): void {
    if (this.reduced) return;
    this.storyIndex = Math.max(0, Math.min(index, this.data.stories.length - 1));
    this.paragraphIndex = 0;
    this.started = true;
    el('intro').hidden = true;
    el('story-panel').hidden = false;
    this.render();
  }

  private progress(): number {
    if (this.reduced) return 1;
    const before = this.data.stories
      .slice(0, this.storyIndex)
      .reduce((total, story) => total + story.paragraphs.length, 0);
    const total = this.data.stories.reduce((sum, story) => sum + story.paragraphs.length, 0);
    return (before + this.paragraphIndex + 1) / total;
  }

  private bind(): void {
    el('begin').addEventListener('click', () => this.begin());
    el('next').addEventListener('click', () => this.next());
    el('prev').addEventListener('click', () => this.prev());
    const nav = el('story-nav');
    this.data.stories.forEach((story, index) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = story.title;
      button.addEventListener('click', () => this.gotoStory(index));
      nav.appendChild(button);
    });
  }

  private render(): void {
    el('book-title').textContent = this.data.title;
    el('book-author').textContent = this.data.author;
    el('intro-title').textContent = this.data.title;
    el('intro-author').textContent = this.data.author;

    const progress = this.progress();
    el<HTMLElement>('progress-fill').style.width = `${(progress * 100).toFixed(2)}%`;
    this.onProgress(progress);

    if (this.reduced) {
      el('story-panel').hidden = true;
      el('all-text').hidden = false;
      const all = el('all-text');
      all.replaceChildren();
      for (const story of this.data.stories) {
        const heading = document.createElement('h2');
        heading.textContent = story.title;
        all.appendChild(heading);
        for (const paragraph of story.paragraphs) {
          const node = document.createElement('p');
          node.textContent = paragraph;
          all.appendChild(node);
        }
      }
      return;
    }

    const story = this.data.stories[this.storyIndex];
    el('story-kicker').textContent = `Cuento ${this.storyIndex + 1} de ${this.data.stories.length}`;
    el('story-title').textContent = story.title;
    el('story-author').textContent = this.data.author;
    el('paragraph').textContent = story.paragraphs[this.paragraphIndex];
    el('counter').textContent = `${this.paragraphIndex + 1} / ${story.paragraphs.length}`;
    Array.from(el('story-nav').children).forEach((node, index) => {
      node.classList.toggle('active', index === this.storyIndex);
    });
  }
}
