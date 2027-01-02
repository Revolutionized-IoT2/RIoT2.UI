import { Constants } from '@/models/constants';

/** An image a node stores and serves itself, such as a camera snapshot (`/api/download/{filename}`). */
const nodeDownload = /^\/api\/download\/([^/]+)$/i;

function parse(url: string | null | undefined): URL | null {
  try {
    return url ? new URL(url) : null;
  } catch {
    return null;
  }
}

/** Over https (remote access) the browser can't load a node's http:// address. */
export function isRemotePage(page: Pick<Location, 'protocol'> | undefined = globalThis.location): boolean {
  return page?.protocol === 'https:';
}

/** True for a node's image URL, which `remoteImageUrl` can pass through the orchestrator. */
export function isNodeImage(url: string): boolean {
  return nodeDownload.test(parse(url)?.pathname ?? '');
}

/**
 * The same image through the orchestrator, for the node that serves it; any other URL is returned unchanged.
 */
export function remoteImageUrl(url: string, nodes: ReadonlyArray<{ id: string; nodeBaseUrl?: string | null }>, apiBase: string): string {
  const image = parse(url);
  const name = image && nodeDownload.exec(image.pathname)?.[1];
  if (!image || !name)
    return url;
  const node = nodes.find(x => parse(x.nodeBaseUrl)?.origin === image.origin);
  if (!node)
    return url;
  return apiBase + Constants.urlNodeDownload
    .replace('{id}', encodeURIComponent(node.id))
    .replace('{name}', name);
}
