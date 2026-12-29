/* Chinese titles turn between words, never inside one; a particle stays with the word before it. The pieces go into the page
   with a possible break between them (style: word-break keep-all). */
export function pieces(t: string): string[] {
  const Seg = (Intl as any).Segmenter;
  if (!Seg) return [t];
  const out: string[] = [];
  let word = false, open = false;
  for (const { segment, isWordLike } of new Seg('zh', { granularity: 'word' }).segment(t)) {
    const opens = /^[“‘《〈（「『]$/.test(segment); // goes with what follows it
    if (!out.length || (!open && (opens || (word && isWordLike && !/^[的了着过们吗呢吧地得]$/.test(segment))))) out.push(segment);
    else out[out.length - 1] += segment;
    word = isWordLike; open = opens;
  }
  // terms the dictionary cuts in two
  for (const term of ['精神分析', '法学院'])
    for (let i = 1; i < out.length; i++)
      if ((out[i - 1] + out[i]).includes(term) && !out[i - 1].includes(term) && !out[i].includes(term)) out.splice(i - 1, 2, out[i - 1] + out[i]);
  return out;
}
