import { describe, expect, it } from 'vitest';
import { EMBED_CONTENT_ID, EMBED_FALLBACK_HEIGHT_PX, EMBED_HEIGHT_MESSAGE, embedHeightMessage, embedSnippet } from '@/lib/embedSnippet';

describe('embed snippet', () => {
  const snippet = embedSnippet('https://buildiq.blackmoncreations.com', {
    slug: 'rowans-rides',
    name: "Rowan's Rides",
  });

  it('allows clipboard write and starts taller than the old 960px frame', () => {
    expect(snippet).toContain('allow="clipboard-write"');
    expect(snippet).toContain(`height:${EMBED_FALLBACK_HEIGHT_PX}px`);
    expect(EMBED_FALLBACK_HEIGHT_PX).toBeGreaterThan(960);
    expect(snippet).not.toContain('min-height:960px');
  });

  it('listens for a height message from this embed only', () => {
    expect(snippet).toContain(EMBED_HEIGHT_MESSAGE);
    expect(snippet).toContain('event.origin !== origin');
    expect(snippet).toContain('event.source !== frame.contentWindow');
    expect(snippet).toContain('https://buildiq.blackmoncreations.com');
    expect(snippet).toContain('id="buildiq-rowans-rides"');
    expect(snippet).toContain('title="Rowan&#39;s Rides planner"');
  });

  it('names a content box that is separate from the viewport', () => {
    expect(EMBED_CONTENT_ID).toBe('buildiq-content');
  });

  it('rejects a height that is not a positive number', () => {
    expect(embedHeightMessage(3050)).toEqual({ type: EMBED_HEIGHT_MESSAGE, height: 3050 });
    expect(embedHeightMessage(5270.2)?.height).toBe(5271);
    expect(embedHeightMessage(0)).toBeNull();
    expect(embedHeightMessage(Number.NaN)).toBeNull();
  });
});
