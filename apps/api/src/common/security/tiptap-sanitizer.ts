const UNSAFE_URL_REGEX = /^\s*(javascript:|vbscript:|data:text\/html)/i;

export function sanitizeTipTapJson(
  node: Record<string, unknown>,
): Record<string, unknown> {
  const clone: Record<string, unknown> = { ...node };

  if (clone.attrs && typeof clone.attrs === 'object') {
    const attrs = { ...(clone.attrs as Record<string, unknown>) };
    for (const key of Object.keys(attrs)) {
      if (key.toLowerCase().startsWith('on')) {
        delete attrs[key];
      }
    }
    if (typeof attrs.href === 'string' && UNSAFE_URL_REGEX.test(attrs.href)) {
      attrs.href = '#';
    }
    if (typeof attrs.src === 'string' && UNSAFE_URL_REGEX.test(attrs.src)) {
      attrs.src = '';
    }
    clone.attrs = attrs;
  }

  if (Array.isArray(clone.marks)) {
    clone.marks = clone.marks.map((m) =>
      typeof m === 'object' && m !== null
        ? sanitizeTipTapJson(m as Record<string, unknown>)
        : m,
    );
  }

  if (Array.isArray(clone.content)) {
    clone.content = clone.content.map((child) =>
      typeof child === 'object' && child !== null
        ? sanitizeTipTapJson(child as Record<string, unknown>)
        : child,
    );
  }

  return clone;
}
