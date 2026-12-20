/** Petit résumé en texte brut d'un article Markdown (sans images, liens ni symboles). */
export function extrait(markdown: string, max = 170): string {
  const brut = markdown
    .replace(/!\[[^\]]*\]\([^)]*\)/g, '')
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/^\s{0,3}(#{1,6}|>|[-*+]|\d+\.)\s+/gm, '')
    .replace(/[*_`~]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
  return brut.length <= max ? brut : `${brut.slice(0, max).replace(/\s+\S*$/, '')}…`;
}

/** Première image d'un article : la photo de couverture, sinon la première image du texte. */
export function premiereImage(a: { image?: string; texte: string }, base: (nom: string) => string): string | undefined {
  if (a.image) return base(a.image);
  return a.texte.match(/!\[[^\]]*\]\(([^)\s]+)\)/)?.[1];
}
