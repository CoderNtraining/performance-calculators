export const EMBED_FALLBACK_HEIGHT_PX = 3600;
export const EMBED_HEIGHT_MESSAGE = 'buildiq:embed-height';
/** Content box measured for iframe height. It is not min-h-screen, so the frame can shrink. */
export const EMBED_CONTENT_ID = 'buildiq-content';

export interface EmbedHeightMessage {
  type: typeof EMBED_HEIGHT_MESSAGE;
  height: number;
}

export function embedHeightMessage(height: number): EmbedHeightMessage | null {
  if (!Number.isFinite(height) || height < 1) return null;
  return { type: EMBED_HEIGHT_MESSAGE, height: Math.ceil(height) };
}

function escapeHtml(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;');
}

function frameId(slug: string): string {
  const safe = slug.toLowerCase().replace(/[^a-z0-9-]/g, '');
  return `buildiq-${safe || 'shop'}`;
}

/**
 * Snippet a shop pastes on its site. The iframe starts at a tall fallback height.
 * The script grows or shrinks it when the embed posts its content height.
 * allow="clipboard-write" lets Share copy a link from inside the frame.
 */
export function embedSnippet(origin: string, shop: { slug: string; name: string }): string {
  const src = `${origin.replace(/\/$/, '')}/shop/${shop.slug}/?embed=1`;
  const id = frameId(shop.slug);
  const srcOrigin = new URL(src).origin;
  const title = escapeHtml(`${shop.name} planner`);

  return `<iframe id="${id}" src="${escapeHtml(src)}" title="${title}" allow="clipboard-write" style="width:100%;height:${EMBED_FALLBACK_HEIGHT_PX}px;border:0"></iframe>
<script>
(function () {
  var frame = document.getElementById(${JSON.stringify(id)});
  if (!frame) return;
  var origin = ${JSON.stringify(srcOrigin)};
  window.addEventListener('message', function (event) {
    if (event.origin !== origin || event.source !== frame.contentWindow) return;
    var data = event.data;
    if (!data || data.type !== ${JSON.stringify(EMBED_HEIGHT_MESSAGE)}) return;
    var height = Number(data.height);
    if (!isFinite(height) || height < 1) return;
    frame.style.height = Math.ceil(height) + 'px';
  });
})();
</script>`;
}
