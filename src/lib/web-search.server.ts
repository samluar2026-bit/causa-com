// Key-free web search (DuckDuckGo HTML) so search works without Lovable AI credits.
const UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Safari/537.36";

const decode = (s: string) =>
  s.replace(/<[^>]+>/g, "").replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&#x27;|&#39;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/\s+/g, " ").trim();

export async function webSearch(query: string) {
  const res = await fetch(`https://html.duckduckgo.com/html/?q=${encodeURIComponent(query)}`, { headers: { "User-Agent": UA } });
  if (!res.ok) return { error: "La búsqueda no está disponible ahora", results: [] };
  const html = await res.text();
  const results: { title: string; url: string; snippet: string }[] = [];
  const re = /class="result__a" href="([^"]+)"[^>]*>([\s\S]*?)<\/a>[\s\S]*?class="result__snippet"[^>]*>([\s\S]*?)<\/a>/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(html)) && results.length < 8) {
    const raw = m[1] ?? "";
    const url = decodeURIComponent(raw.match(/uddg=([^&]+)/)?.[1] ?? raw);
    if (url.includes("duckduckgo.com/y.js")) continue;
    results.push({ title: decode(m[2] ?? ""), url, snippet: decode(m[3] ?? "") });
  }
  return { results };
}

export async function readPage(url: string) {
  if (!/^https?:\/\//.test(url)) return { error: "URL inválida" };
  try {
    const res = await fetch(url, { headers: { "User-Agent": UA } });
    const html = await res.text();
    const links: { text: string; url: string }[] = [];
    for (const m of html.matchAll(/<a[^>]+href="([^"#][^"]*)"[^>]*>([\s\S]*?)<\/a>/gi)) {
      const label = decode(m[2] ?? "");
      if (!label || label.length > 80) continue;
      try { links.push({ text: label, url: new URL(m[1] ?? "", url).href }); } catch { /* skip */ }
      if (links.length >= 40) break;
    }
    const text = decode(html.replace(/<(script|style|noscript)[\s\S]*?<\/\1>/gi, " "));
    return { url, text: text.slice(0, 6000), links };
  } catch {
    return { error: "No se pudo leer la página" };
  }
}
