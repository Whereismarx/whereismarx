/* Chinese titles turn between words, never inside one; a particle stays with the word before it. The pieces go into the page
   with a possible break between them (style: word-break keep-all). */
export function pieces(t: string): string[] {
  const Seg = (Intl as any).Segmenter;
  if (!Seg) return [t];
  const out: string[] = [];
  let word = false;
  for (const { segment, isWordLike } of new Seg('zh', { granularity: 'word' }).segment(t)) {
    if (out.length && !(word && isWordLike && !/^[的了着过们吗呢吧地得]$/.test(segment))) out[out.length - 1] += segment;
    else out.push(segment);
    word = isWordLike;
  }
  return out;
}
