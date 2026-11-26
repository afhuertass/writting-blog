import type { Theme } from './types';

export const themes: Record<string, Theme> = {
  'el-ultimo-regalo': {
    background: 0x15110f,
    fog: 0x1e1712,
    accent: 0x8a1726,
    particle: 0xb05a63,
    particleSize: 0.07,
    drift: 0.35,
    motifHeight: 2.4,
    motifRatio: 1,
  },
  elultimodiaenbogota: {
    background: 0x1b150f,
    fog: 0x2a1e12,
    accent: 0xb5651d,
    particle: 0xffcdd2,
    particleSize: 0.05,
    drift: 0.7,
    motifHeight: 2.2,
    motifRatio: 0.77,
  },
  trenesmanzanas: {
    background: 0x141a20,
    fog: 0x22303a,
    accent: 0x6d2026,
    particle: 0xe8eef2,
    particleSize: 0.09,
    drift: 0.25,
    motifHeight: 2.4,
    motifRatio: 1,
  },
  _default: {
    background: 0x151210,
    fog: 0x1e1712,
    accent: 0x6d2026,
    particle: 0xb08a8a,
    particleSize: 0.06,
    drift: 0.4,
    motifHeight: 2.4,
    motifRatio: 1,
  },
};

export function themeFor(slug: string): Theme {
  return themes[slug] ?? themes._default;
}
