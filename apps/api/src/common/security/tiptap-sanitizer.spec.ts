import { sanitizeTipTapJson } from './tiptap-sanitizer';

describe('sanitizeTipTapJson (XSS Prevention)', () => {
  it('strips javascript: hrefs, data:text/html srcs, and on* attributes', () => {
    const dirty = {
      type: 'doc',
      content: [
        {
          type: 'paragraph',
          content: [
            {
              type: 'text',
              text: 'Click me',
              marks: [
                {
                  type: 'link',
                  attrs: { href: 'javascript:alert(1)', onclick: 'evil()' },
                },
              ],
            },
          ],
        },
        {
          type: 'image',
          attrs: { src: 'data:text/html,<script>alert(1)</script>', onerror: 'x' },
        },
      ],
    };

    const clean = sanitizeTipTapJson(dirty) as {
      content: Array<{
        content?: Array<{ marks?: Array<{ attrs: Record<string, unknown> }> }>;
        attrs?: Record<string, unknown>;
      }>;
    };

    const linkAttrs = clean.content[0].content?.[0].marks?.[0].attrs;
    expect(linkAttrs?.href).toBe('#');
    expect(linkAttrs?.onclick).toBeUndefined();

    const imgAttrs = clean.content[1].attrs;
    expect(imgAttrs?.src).toBe('');
    expect(imgAttrs?.onerror).toBeUndefined();
  });
});
