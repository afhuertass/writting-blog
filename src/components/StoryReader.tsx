import { useEffect, useRef, useState, type CSSProperties } from 'react';
import type { Story } from '../types';

export interface ReaderTheme {
  paper: string;
  glow: string;
  accent: string;
}

interface Props {
  story: Story;
  author: string;
  theme: ReaderTheme;
  onBack: () => void;
}

export function StoryReader({ story, author, theme, onBack }: Props) {
  const [progress, setProgress] = useState(0);
  const articleRef = useRef<HTMLElement | null>(null);
  const reduced = useRef(window.matchMedia('(prefers-reduced-motion: reduce)').matches).current;

  useEffect(() => {
    window.scrollTo(0, 0);
    setProgress(0);
  }, [story.slug]);

  useEffect(() => {
    const onScroll = (): void => {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      setProgress(max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 1);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, [story.slug]);

  useEffect(() => {
    const article = articleRef.current;
    if (!article || reduced) return;
    article.classList.add('js-reveal');
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            observer.unobserve(entry.target);
          }
        }
      },
      { rootMargin: '0px 0px -8% 0px', threshold: 0.04 },
    );
    article.querySelectorAll('.story-paragraph').forEach((node) => observer.observe(node));
    return () => {
      observer.disconnect();
      article.classList.remove('js-reveal');
    };
  }, [story.slug, reduced]);

  const style = {
    '--accent': theme.accent,
    '--paper': theme.paper,
    '--glow': theme.glow,
    '--scroll': reduced ? '0' : progress.toFixed(3),
    '--parallax-x': reduced ? '0px' : `${(-40 * progress).toFixed(1)}px`,
    '--parallax-y': reduced ? '0px' : `${(60 * progress).toFixed(1)}px`,
    '--parallax-x-b': reduced ? '0px' : `${(30 * progress).toFixed(1)}px`,
    '--parallax-y-b': reduced ? '0px' : `${(-50 * progress).toFixed(1)}px`,
  } as CSSProperties;

  return (
    <main className="reader-page" style={style}>
      <div className="atmosphere" aria-hidden="true">
        <img
          className={`motif-backdrop motif-${story.slug}`}
          src={`/motifs/${story.slug}.svg`}
          alt=""
        />
        <div className="glow glow-a" />
        <div className="glow glow-b" />
        <div className="atmosphere-grain" />
      </div>

      <header className="reader-header">
        <button type="button" className="back-button" onClick={onBack}>← Volver</button>
        <span className="reader-title">{story.title}</span>
        <span className="reader-author">{author}</span>
      </header>

      <div className="reader-progress" aria-hidden="true">
        <div className="reader-progress-fill" style={{ width: `${(progress * 100).toFixed(2)}%` }} />
      </div>

      <article className="story-article" ref={articleRef}>
        <p className="story-label">{story.title}</p>
        {story.paragraphs.map((paragraph, index) => (
          <p className="story-paragraph" key={`${story.slug}-${index}`}>{paragraph}</p>
        ))}
      </article>

      <footer className="article-end">
        <span>Fin · {story.title}</span>
        <button type="button" onClick={onBack}>Volver al índice</button>
      </footer>
    </main>
  );
}
