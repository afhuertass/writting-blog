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
  nextStory: Story | null;
  onBack: () => void;
  onNext: () => void;
}

export function StoryReader({ story, author, theme, nextStory, onBack, onNext }: Props) {
  const [progress, setProgress] = useState(0);
  const [focus, setFocus] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    document.body.classList.toggle('focus-active', focus);
    return () => document.body.classList.remove('focus-active');
  }, [focus]);

  const articleRef = useRef<HTMLElement | null>(null);
  const reduced = useRef(window.matchMedia('(prefers-reduced-motion: reduce)').matches).current;
  const last = story.paragraphs.length - 1;

  const wordsLeft = story.paragraphs
    .slice(progress >= 0.999 ? last + 1 : Math.floor(progress * story.paragraphs.length))
    .join(' ')
    .split(/\s+/)
    .filter(Boolean).length;
  const minutesLeft = Math.max(1, Math.round(wordsLeft / 180));

  const copyLink = async (): Promise<void> => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      window.prompt('Copia este enlace', window.location.href);
    }
  };

  useEffect(() => {
    window.scrollTo(0, 0);
    setProgress(0);
    setFocus(false);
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
    if (!article || reduced || focus) return;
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
  }, [story.slug, reduced, focus]);

  useEffect(() => {
    const handleKey = (event: KeyboardEvent): void => {
      if (event.key === 'f' || event.key === 'F') {
        setFocus((current) => !current);
      } else if (event.key === 'Escape') {
        if (focus) setFocus(false);
        else onBack();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [focus, onBack]);

  const style = {
    '--accent': theme.accent,
    '--paper': theme.paper,
    '--glow': theme.glow,
    '--scroll': reduced || focus ? '0' : progress.toFixed(3),
    '--parallax-x': reduced || focus ? '0px' : `${(-40 * progress).toFixed(1)}px`,
    '--parallax-y': reduced || focus ? '0px' : `${(60 * progress).toFixed(1)}px`,
    '--parallax-x-b': reduced || focus ? '0px' : `${(30 * progress).toFixed(1)}px`,
    '--parallax-y-b': reduced || focus ? '0px' : `${(-50 * progress).toFixed(1)}px`,
  } as CSSProperties;

  return (
    <main className={`reader-page${focus ? ' focus-mode' : ''}`} style={style}>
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
        <button
          type="button"
          className="focus-toggle"
          aria-pressed={focus}
          onClick={() => setFocus((current) => !current)}
        >
          {focus ? 'Salir de foco' : 'Foco'}
        </button>
        <button type="button" className="copy-link" onClick={copyLink}>
          {copied ? 'Copiado' : 'Copiar enlace'}
        </button>
        <span className="reader-title">{story.title}</span>
        <span className="reader-author">{author}</span>
        <span className="reader-time">≈ {minutesLeft} min restantes</span>
      </header>

      <div className="reader-progress" aria-hidden="true">
        <div className="reader-progress-fill" style={{ width: `${(progress * 100).toFixed(2)}%` }} />
      </div>

      <article className="story-article" ref={articleRef}>
        <p className="story-kicker">
          {story.system ? `Sistema ${story.system}` : 'Cuento'}
          {story.anchor ? ` · Ancla ${story.anchor}` : ''}
        </p>
        <h1 className="article-title">{story.title}</h1>
        <p className="article-byline">{author}</p>
        {story.summary && <p className="article-standfirst">{story.summary}</p>}
        {story.paragraphs.map((paragraph, index) => (
          <p className="story-paragraph" key={`${story.slug}-${index}`}>{paragraph}</p>
        ))}
      </article>

      <footer className="article-end">
        <span>Fin · {story.title}</span>
        <div className="article-end-actions">
          <button type="button" onClick={onBack}>Índice</button>
          {nextStory && (
            <button type="button" onClick={onNext}>Siguiente: {nextStory.title} →</button>
          )}
        </div>
      </footer>
    </main>
  );
}
