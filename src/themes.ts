import type { Story, Theme, Waypoint } from './types';

const storyOrder = ['trenesmanzanas', 'elultimodiaenbogota', 'el-ultimo-regalo'];

export const themes: Record<string, Theme> = {
  trenesmanzanas: {
    background: 0x141a20,
    fog: 0x22303a,
    accent: 0x6d2026,
    ground: 0xbfc7cc,
    light: 0xe8eef2,
  },
  elultimodiaenbogota: {
    background: 0x1b150f,
    fog: 0x2a1e12,
    accent: 0xb5651d,
    ground: 0x241b14,
    light: 0xffb347,
  },
  'el-ultimo-regalo': {
    background: 0x15110f,
    fog: 0x1e1712,
    accent: 0x8a1726,
    ground: 0x111318,
    light: 0xb05a63,
  },
  _default: {
    background: 0x151210,
    fog: 0x1e1712,
    accent: 0x6d2026,
    ground: 0x1e1712,
    light: 0xb08a8a,
  },
};

export function themeFor(slug: string): Theme {
  return themes[slug] ?? themes._default;
}

export function orderedStories(stories: Story[]): Story[] {
  const bySlug = new Map(stories.map((story) => [story.slug, story]));
  const ordered = storyOrder
    .map((slug) => bySlug.get(slug))
    .filter((story): story is Story => Boolean(story));
  for (const story of stories) {
    if (!ordered.includes(story)) ordered.push(story);
  }
  return ordered;
}

export const SEGMENT_LENGTH = 70;

export function buildWaypoints(stories: Story[]): Waypoint[] {
  const waypoints: Waypoint[] = [];
  stories.forEach((story, storyIndex) => {
    story.paragraphs.forEach((_paragraph, paragraphIndex) => {
      const span = Math.max(story.paragraphs.length - 1, 1);
      const t = paragraphIndex / span;
      waypoints.push({
        slug: story.slug,
        paragraphIndex,
        position: [
          (paragraphIndex % 2 === 0 ? -1 : 1) * 0.8,
          1.7 + (paragraphIndex % 3) * 0.12,
          -(storyIndex * SEGMENT_LENGTH + 8 + t * 48),
        ],
      });
    });
  });
  return waypoints;
}

export function totalLength(stories: Story[]): number {
  return stories.length * SEGMENT_LENGTH;
}
