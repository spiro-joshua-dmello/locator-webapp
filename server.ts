import { serve, file } from "bun";

const CLIENT_DIR = "./dist";
const INDEX_PATH = `${CLIENT_DIR}/index.html`;

const HTML_ASSET_RE = /(src|href)="([^"]+\.(js|css|png|jpg|svg|webp|ico))"/g;

const JS_ASSET_RE =
  /(from\s+['"]([^'"]+\.(js|css|png|jpg|svg|webp|ico))['"]|['"]([^'"]+\.(js|css|png|jpg|svg|webp|ico))['"])/g;

function appendKeyParam(assetPath: string, key: string): string {
  const separator = assetPath.includes("?") ? "&" : "?";
  return `${assetPath}${separator}key=${encodeURIComponent(key)}`;
}

async function staticFile(path: string) {
  const asset = file(path);
  return (await asset.exists()) ? asset : null;
}

async function rewriteJsImports(asset: ReturnType<typeof file>, key: string) {
  let js = await asset.text();

  js = js.replace(JS_ASSET_RE, (match, _full, path1, _ext1, path2) => {
    const target = path1 || path2;
    if (!target) return match;
    return match.replace(target, appendKeyParam(target, key));
  });

  return new Response(js, {
    headers: { "Content-Type": "application/javascript" },
  });
}

async function serveIndex(key?: string) {
  const index = file(INDEX_PATH);
  let html = await index.text();

  if (key) {
    html = html.replace(HTML_ASSET_RE, (match, attr, path) => {
      return `${attr}="${appendKeyParam(path, key)}"`;
    });
  }

  return new Response(html, {
    headers: { "Content-Type": "text/html" },
  });
}

serve({
  port: 8080,

  async fetch(req: Request): Promise<Response> {
    const url = new URL(req.url);
    const key = url.searchParams.get("key") ?? undefined;
    const pathname = url.pathname;

    if (!pathname.endsWith("/")) {
      const asset = await staticFile(`${CLIENT_DIR}${pathname}`);

      if (asset) {
        if (pathname.endsWith(".js") && key) {
          return rewriteJsImports(asset, key);
        }
        return new Response(asset);
      }
    }

    return serveIndex(key);
  },
});
