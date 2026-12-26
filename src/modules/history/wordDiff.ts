export type DiffSegmentType = 'same' | 'add' | 'del';

export interface DiffSegment {
  type: DiffSegmentType;
  text: string;
}

/** Above this many DP cells we fall back to a coarse "replaced block" diff to stay fast. */
const MAX_DP_CELLS = 2_500_000;

function tokenize(text: string): string[] {
  return text.split(/(\s+)/).filter((t) => t.length > 0);
}

function pushSegment(out: DiffSegment[], type: DiffSegmentType, text: string) {
  if (!text) return;
  const last = out[out.length - 1];
  if (last && last.type === type) {
    last.text += text;
  } else {
    out.push({ type, text });
  }
}

/**
 * Word-level diff (whitespace preserved) from `before` to `after`.
 * Works for Latin and Arabic text alike since it splits on whitespace only.
 */
export function diffWords(before: string, after: string): DiffSegment[] {
  const a = tokenize(before);
  const b = tokenize(after);
  const out: DiffSegment[] = [];

  let start = 0;
  while (start < a.length && start < b.length && a[start] === b[start]) start++;

  let endA = a.length;
  let endB = b.length;
  while (endA > start && endB > start && a[endA - 1] === b[endB - 1]) {
    endA--;
    endB--;
  }

  pushSegment(out, 'same', a.slice(0, start).join(''));

  const midA = a.slice(start, endA);
  const midB = b.slice(start, endB);
  const n = midA.length;
  const m = midB.length;

  if (n === 0 || m === 0 || (n + 1) * (m + 1) > MAX_DP_CELLS) {
    pushSegment(out, 'del', midA.join(''));
    pushSegment(out, 'add', midB.join(''));
  } else {
    // LCS lengths table, (n+1) x (m+1), filled from the end.
    const width = m + 1;
    const dp = new Uint32Array((n + 1) * width);
    for (let i = n - 1; i >= 0; i--) {
      for (let j = m - 1; j >= 0; j--) {
        dp[i * width + j] =
          midA[i] === midB[j]
            ? dp[(i + 1) * width + (j + 1)] + 1
            : Math.max(dp[(i + 1) * width + j], dp[i * width + (j + 1)]);
      }
    }
    let i = 0;
    let j = 0;
    while (i < n && j < m) {
      if (midA[i] === midB[j]) {
        pushSegment(out, 'same', midA[i]);
        i++;
        j++;
      } else if (dp[(i + 1) * width + j] >= dp[i * width + (j + 1)]) {
        pushSegment(out, 'del', midA[i]);
        i++;
      } else {
        pushSegment(out, 'add', midB[j]);
        j++;
      }
    }
    while (i < n) pushSegment(out, 'del', midA[i++]);
    while (j < m) pushSegment(out, 'add', midB[j++]);
  }

  pushSegment(out, 'same', a.slice(endA).join(''));
  return out;
}

export function diffStats(segments: DiffSegment[]): { added: number; removed: number } {
  let added = 0;
  let removed = 0;
  for (const s of segments) {
    if (s.type === 'same') continue;
    const words = s.text.split(/\s+/).filter(Boolean).length;
    if (s.type === 'add') added += words;
    else removed += words;
  }
  return { added, removed };
}
