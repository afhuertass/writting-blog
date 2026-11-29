export type Scene = 'space' | 'forest' | 'mixed';

const spaceSlugs = new Set([
  'el-mensajero',
  'nunca-encontramos-a-los-otros',
  'paula-en-el-fin-del-mundo',
  'un-coctel-para-regresar-a-casa',
]);

const forestSlugs = new Set([
  'trenesmanzanas',
  'el-ultimo-regalo',
  'elultimodiaenbogota',
  'mientrasdescansomicabeza',
]);

export function sceneForSlug(slug: string | null): Scene {
  if (slug && spaceSlugs.has(slug)) return 'space';
  if (slug && forestSlugs.has(slug)) return 'forest';
  return 'mixed';
}
