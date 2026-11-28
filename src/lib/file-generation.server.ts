// Server-only file generation for the Causa chat. Never import from client code.
// Converts model-provided content into real downloadable files (docx/pdf/html/plain)
// and stores them in the "media" storage bucket.

const MAX_CONTENT_LENGTH = 400_000;

const MIME_BY_EXT: Record<string, string> = {
  docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  pdf: "application/pdf",
  html: "text/html; charset=utf-8",
  htm: "text/html; charset=utf-8",
  txt: "text/plain; charset=utf-8",
  csv: "text/csv; charset=utf-8",
  md: "text/markdown; charset=utf-8",
  json: "application/json; charset=utf-8",
  xml: "application/xml; charset=utf-8",
  js: "text/javascript; charset=utf-8",
  mjs: "text/javascript; charset=utf-8",
  ts: "text/plain; charset=utf-8",
  tsx: "text/plain; charset=utf-8",
  py: "text/x-python; charset=utf-8",
  css: "text/css; charset=utf-8",
  svg: "image/svg+xml",
  yaml: "text/yaml; charset=utf-8",
  yml: "text/yaml; charset=utf-8",
  sql: "text/plain; charset=utf-8",
  sh: "text/x-shellscript; charset=utf-8",
};

export type FileKind = "docx" | "pdf" | "html" | "xlsx" | "plain";

export interface GeneratedFileResult {
  path: string;
  filename: string;
  title: string;
  mimeType: string;
  sizeBytes: number;
  kind: FileKind;
}

function safeFilename(input: string): string {
  const cleaned = (input || "archivo")
    .normalize("NFC")
    .replace(/[\\/:*?"<>|\u0000-\u001f]/g, "-")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 80);
  return cleaned || "archivo";
}

// --- Markdown subset parser (shared by docx / pdf / html renderers) ---

type MdBlock =
  | { kind: "heading"; level: number; text: string }
  | { kind: "paragraph"; text: string }
  | { kind: "bullet"; items: string[] }
  | { kind: "numbered"; items: string[] }
  | { kind: "table"; rows: string[][] }
  | { kind: "rule" };

function parseMarkdown(text: string): MdBlock[] {
  const blocks: MdBlock[] = [];
  const lines = text.replace(/\r\n/g, "\n").split("\n");
  let i = 0;

  while (i < lines.length) {
    const line = lines[i] ?? "";
    const trimmed = line.trim();

    if (!trimmed) {
      i += 1;
      continue;
    }

    const heading = /^(#{1,6})\s+(.*)$/.exec(trimmed);
    if (heading) {
      blocks.push({ kind: "heading", level: Math.min(heading[1]!.length, 4), text: heading[2]!.trim() });
      i += 1;
      continue;
    }

    if (/^(-{3,}|\*{3,}|_{3,})$/.test(trimmed)) {
      blocks.push({ kind: "rule" });
      i += 1;
      continue;
    }

    if (trimmed.startsWith("|") && i + 1 < lines.length && /^\s*\|?[\s:|-]+\|?\s*$/.test(lines[i + 1] ?? "") && (lines[i + 1] ?? "").includes("-")) {
      const rows: string[][] = [];
      while (i < lines.length && (lines[i] ?? "").trim().startsWith("|")) {
        const cells = (lines[i] ?? "")
          .trim()
          .replace(/^\|/, "")
          .replace(/\|$/, "")
          .split("|")
          .map((c) => c.trim());
        if (!cells.every((c) => /^:?-+:?$/.test(c))) rows.push(cells);
        i += 1;
      }
      if (rows.length > 0) {
        blocks.push({ kind: "table", rows });
        continue;
      }
    }

    if (/^[-*•]\s+/.test(trimmed)) {
      const items: string[] = [];
      while (i < lines.length && /^[-*•]\s+/.test((lines[i] ?? "").trim())) {
        items.push((lines[i] ?? "").trim().replace(/^[-*•]\s+/, ""));
        i += 1;
      }
      blocks.push({ kind: "bullet", items });
      continue;
    }

    if (/^\d+[.)]\s+/.test(trimmed)) {
      const items: string[] = [];
      while (i < lines.length && /^\d+[.)]\s+/.test((lines[i] ?? "").trim())) {
        items.push((lines[i] ?? "").trim().replace(/^\d+[.)]\s+/, ""));
        i += 1;
      }
      blocks.push({ kind: "numbered", items });
      continue;
    }

    // Paragraph: gather consecutive non-special lines.
    const paraLines: string[] = [];
    while (i < lines.length) {
      const t = (lines[i] ?? "").trim();
      if (!t) break;
      if (
        /^(#{1,6})\s+/.test(t) ||
        /^(-{3,}|\*{3,}|_{3,})$/.test(t) ||
        /^[-*•]\s+/.test(t) ||
        /^\d+[.)]\s+/.test(t) ||
        (t.startsWith("|") && i + 1 < lines.length && (lines[i + 1] ?? "").includes("-") && /^\s*\|?[\s:|-]+\|?\s*$/.test(lines[i + 1] ?? ""))
      ) {
        break;
      }
      paraLines.push(t);
      i += 1;
    }
    if (paraLines.length > 0) blocks.push({ kind: "paragraph", text: paraLines.join(" ") });
  }

  return blocks;
}

function stripInline(text: string): string {
  return text
    .replace(/\*\*([^*]+)\*\*/g, "$1")
    .replace(/(^|[\s(])\*([^*\n]+)\*/g, "$1$2")
    .replace(/`([^`]+)`/g, "$1");
}

// --- DOCX rendering ---

interface DocxModule {
  Document: new (options: unknown) => unknown;
  Packer: { toBuffer: (doc: unknown) => Promise<Buffer> };
  Paragraph: new (options: unknown) => unknown;
  TextRun: new (options: unknown) => unknown;
  Table: new (options: unknown) => unknown;
  TableRow: new (options: unknown) => unknown;
  TableCell: new (options: unknown) => unknown;
  HeadingLevel: { HEADING_1: string; HEADING_2: string; HEADING_3: string };
  AlignmentType: { CENTER: string };
  WidthType: { DXA: string };
  ShadingType: { CLEAR: string };
  BorderStyle: { SINGLE: string };
}

async function renderDocx(title: string, content: string): Promise<Uint8Array> {
  const docx = (await import("docx")) as unknown as DocxModule;
  const { Document, Packer, Paragraph, TextRun, Table, TableRow, TableCell, HeadingLevel, AlignmentType, WidthType, ShadingType, BorderStyle } = docx;

  function inlineRuns(text: string): unknown[] {
    const runs: unknown[] = [];
    const regex = /(\*\*[^*]+\*\*|\*[^*\n]+\*|`[^`]+`)/g;
    let last = 0;
    let match: RegExpExecArray | null;
    while ((match = regex.exec(text)) !== null) {
      if (match.index > last) runs.push(new TextRun({ text: text.slice(last, match.index) }));
      const token = match[0];
      if (token.startsWith("**")) {
        runs.push(new TextRun({ text: token.slice(2, -2), bold: true }));
      } else if (token.startsWith("`")) {
        runs.push(new TextRun({ text: token.slice(1, -1), font: "Courier New" }));
      } else {
        runs.push(new TextRun({ text: token.slice(1, -1), italics: true }));
      }
      last = match.index + token.length;
    }
    if (last < text.length) runs.push(new TextRun({ text: text.slice(last) }));
    return runs.length > 0 ? runs : [new TextRun({ text: "" })];
  }

  const children: unknown[] = [
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { after: 360 },
      children: [new TextRun({ text: title, bold: true, size: 36 })],
    }),
  ];

  for (const block of parseMarkdown(content)) {
    switch (block.kind) {
      case "heading": {
        const level = block.level <= 1 ? HeadingLevel.HEADING_1 : block.level === 2 ? HeadingLevel.HEADING_2 : HeadingLevel.HEADING_3;
        children.push(new Paragraph({ heading: level, spacing: { before: 240, after: 120 }, children: [new TextRun({ text: stripInline(block.text) })] }));
        break;
      }
      case "paragraph":
        children.push(new Paragraph({ spacing: { after: 160 }, children: inlineRuns(block.text) }));
        break;
      case "bullet":
        for (const item of block.items) {
          children.push(new Paragraph({ spacing: { after: 80 }, bullet: { level: 0 }, children: inlineRuns(item) }));
        }
        break;
      case "numbered":
        for (const item of block.items) {
          children.push(new Paragraph({ spacing: { after: 80 }, numbering: { reference: "causa-numbers", level: 0 }, children: inlineRuns(item) }));
        }
        break;
      case "rule":
        children.push(
          new Paragraph({
            spacing: { before: 120, after: 120 },
            border: { bottom: { style: BorderStyle.SINGLE, size: 6, color: "CCCCCC", space: 1 } },
            children: [],
          }),
        );
        break;
      case "table": {
        const cols = Math.max(...block.rows.map((r) => r.length));
        const colWidth = Math.floor(9360 / Math.max(cols, 1));
        const columnWidths = Array.from({ length: cols }, () => colWidth);
        const cellBorders = {
          top: { style: BorderStyle.SINGLE, size: 1, color: "CCCCCC" },
          bottom: { style: BorderStyle.SINGLE, size: 1, color: "CCCCCC" },
          left: { style: BorderStyle.SINGLE, size: 1, color: "CCCCCC" },
          right: { style: BorderStyle.SINGLE, size: 1, color: "CCCCCC" },
        };
        const rows = block.rows.map((cells, rowIndex) =>
          new TableRow({
            children: Array.from({ length: cols }, (_, c) =>
              new TableCell({
                borders: cellBorders,
                width: { size: colWidth, type: WidthType.DXA },
                shading: rowIndex === 0 ? { fill: "F3E6DA", type: ShadingType.CLEAR } : undefined,
                margins: { top: 80, bottom: 80, left: 120, right: 120 },
                children: [new Paragraph({ children: inlineRuns(cells[c] ?? "") })],
              }),
            ),
          }),
        );
        children.push(new Table({ width: { size: 9360, type: WidthType.DXA }, columnWidths, rows }));
        children.push(new Paragraph({ children: [] }));
        break;
      }
    }
  }

  const document = new Document({
    styles: {
      default: { document: { run: { font: "Arial", size: 22 } } },
      paragraphStyles: [
        { id: "Heading1", name: "Heading 1", basedOn: "Normal", next: "Normal", quickFormat: true, run: { size: 30, bold: true, font: "Arial" }, paragraph: { spacing: { before: 240, after: 120 }, outlineLevel: 0 } },
        { id: "Heading2", name: "Heading 2", basedOn: "Normal", next: "Normal", quickFormat: true, run: { size: 26, bold: true, font: "Arial" }, paragraph: { spacing: { before: 200, after: 100 }, outlineLevel: 1 } },
        { id: "Heading3", name: "Heading 3", basedOn: "Normal", next: "Normal", quickFormat: true, run: { size: 23, bold: true, font: "Arial" }, paragraph: { spacing: { before: 160, after: 80 }, outlineLevel: 2 } },
      ],
    },
    numbering: {
      config: [
        {
          reference: "causa-numbers",
          levels: [
            {
              level: 0,
              format: "decimal" as const,
              text: "%1.",
              alignment: "left" as const,
              style: { paragraph: { indent: { left: 720, hanging: 360 } } },
            },
          ],
        },
      ],
    },
    sections: [
      {
        properties: {
          page: {
            size: { width: 11906, height: 16838 },
            margin: { top: 1440, right: 1440, bottom: 1440, left: 1440 },
          },
        },
        children,
      },
    ],
  });

  const buffer = await Packer.toBuffer(document);
  return new Uint8Array(buffer);
}

// --- PDF rendering ---

const WINANSI_REPLACEMENTS: Record<string, string> = {
  "\u2018": "'",
  "\u2019": "'",
  "\u201A": ",",
  "\u201C": '"',
  "\u201D": '"',
  "\u2013": "-",
  "\u2014": "-",
  "\u2026": "...",
  "\u00A0": " ",
  "\u2022": "-",
  "\t": "  ",
};

function sanitizePdfText(text: string): string {
  let out = "";
  for (const char of text) {
    if (WINANSI_REPLACEMENTS[char] !== undefined) {
      out += WINANSI_REPLACEMENTS[char];
    } else if (char === "\n") {
      out += "\n";
    } else if (char.charCodeAt(0) <= 255) {
      out += char;
    } else {
      out += "";
    }
  }
  return out;
}

function wrapText(text: string, maxChars: number): string[] {
  const words = text.split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let current = "";
  for (const word of words) {
    if (current.length === 0) current = word;
    else if (current.length + 1 + word.length <= maxChars) current += ` ${word}`;
    else {
      lines.push(current);
      current = word;
    }
  }
  if (current) lines.push(current);
  return lines.length > 0 ? lines : [""];
}

interface PdfLibModule {
  PDFDocument: {
    create: () => {
      addPage: (size: [number, number]) => {
        drawText: (text: string, options: Record<string, unknown>) => void;
        drawLine: (options: Record<string, unknown>) => void;
        getSize: () => { width: number; height: number };
      };
      embedFont: (font: unknown) => {
        widthOfTextAtSize: (text: string, size: number) => number;
        height: number;
      };
      save: () => Promise<Uint8Array>;
    };
  };
  StandardFonts: { Helvetica: unknown; HelveticaBold: unknown; HelveticaOblique: unknown };
  rgb: (r: number, g: number, b: number) => unknown;
}

async function renderPdf(title: string, content: string): Promise<Uint8Array> {
  const pdfLib = (await import("pdf-lib")) as unknown as PdfLibModule;
  const { PDFDocument, StandardFonts, rgb } = pdfLib;

  const doc = await PDFDocument.create();
  const regular = await doc.embedFont(StandardFonts.Helvetica);
  const bold = await doc.embedFont(StandardFonts.HelveticaBold);

  const pageWidth = 612;
  const pageHeight = 792;
  const margin = 60;
  const contentWidth = pageWidth - margin * 2;

  let page = doc.addPage([pageWidth, pageHeight]);
  let cursorY = pageHeight - margin;

  function newPage() {
    page = doc.addPage([pageWidth, pageHeight]);
    cursorY = pageHeight - margin;
  }

  function ensureSpace(amount: number) {
    if (cursorY - amount < margin) newPage();
  }

  function drawLines(text: string, font: typeof regular, size: number, gapAfter: number, color = rgb(0.1, 0.1, 0.12)) {
    const lineHeight = size * 1.42;
    const maxChars = Math.floor(contentWidth / (size * 0.5));
    const safe = sanitizePdfText(stripInline(text));
    for (const paragraph of safe.split("\n")) {
      for (const line of wrapText(paragraph, maxChars)) {
        ensureSpace(lineHeight);
        page.drawText(line, { x: margin, y: cursorY - size, size, font, color });
        cursorY -= lineHeight;
      }
    }
    cursorY -= gapAfter;
  }

  // Title
  for (const line of wrapText(sanitizePdfText(title), Math.floor(contentWidth / 10))) {
    ensureSpace(24);
    page.drawText(line, { x: margin, y: cursorY - 20, size: 20, font: bold, color: rgb(0.1, 0.1, 0.12) });
    cursorY -= 24;
  }
  cursorY -= 10;

  for (const block of parseMarkdown(content)) {
    switch (block.kind) {
      case "heading": {
        const size = block.level <= 1 ? 17 : block.level === 2 ? 14 : 12;
        drawLines(block.text, bold, size, 6, rgb(0.55, 0.32, 0.12));
        break;
      }
      case "paragraph":
        drawLines(block.text, regular, 11, 10);
        break;
      case "bullet":
        for (const item of block.items) {
          ensureSpace(15);
          page.drawText("-", { x: margin, y: cursorY - 11, size: 11, font: regular, color: rgb(0.1, 0.1, 0.12) });
          const lines = wrapText(sanitizePdfText(stripInline(item)), Math.floor(contentWidth / 5.5) - 2);
          for (const line of lines) {
            ensureSpace(15);
            page.drawText(line, { x: margin + 16, y: cursorY - 11, size: 11, font: regular, color: rgb(0.1, 0.1, 0.12) });
            cursorY -= 15.6;
          }
          cursorY -= 2;
        }
        cursorY -= 6;
        break;
      case "numbered":
        block.items.forEach((item, index) => {
          const lines = wrapText(sanitizePdfText(stripInline(item)), Math.floor(contentWidth / 5.5) - 4);
          lines.forEach((line, lineIndex) => {
            ensureSpace(15);
            const prefix = lineIndex === 0 ? `${index + 1}. ` : "";
            page.drawText(`${prefix}${line}`, { x: margin, y: cursorY - 11, size: 11, font: regular, color: rgb(0.1, 0.1, 0.12) });
            cursorY -= 15.6;
          });
        });
        cursorY -= 8;
        break;
      case "rule":
        ensureSpace(20);
        page.drawLine({
          start: { x: margin, y: cursorY - 8 },
          end: { x: pageWidth - margin, y: cursorY - 8 },
          thickness: 0.7,
          color: rgb(0.75, 0.75, 0.75),
        });
        cursorY -= 22;
        break;
      case "table": {
        for (let rowIndex = 0; rowIndex < block.rows.length; rowIndex += 1) {
          const cells = block.rows[rowIndex] ?? [];
          const font = rowIndex === 0 ? bold : regular;
          const joined = cells.map((c) => stripInline(c)).join("   |   ");
          for (const line of wrapText(sanitizePdfText(joined), Math.floor(contentWidth / 5.5))) {
            ensureSpace(15);
            page.drawText(line, { x: margin, y: cursorY - 11, size: 10.5, font, color: rgb(0.1, 0.1, 0.12) });
            cursorY -= 15;
          }
        }
        cursorY -= 10;
        break;
      }
    }
  }

  return doc.save();
}

// --- HTML rendering ---

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function inlineHtml(text: string): string {
  return escapeHtml(text)
    .replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>")
    .replace(/(^|[\s(])\*([^*\n]+)\*/g, "$1<em>$2</em>")
    .replace(/`([^`]+)`/g, "<code>$1</code>");
}

function markdownToHtmlBody(content: string): string {
  const blocks = parseMarkdown(content);
  const parts: string[] = [];
  for (const block of blocks) {
    switch (block.kind) {
      case "heading":
        parts.push(`<h${Math.min(block.level, 4)}>${inlineHtml(block.text)}</h${Math.min(block.level, 4)}>`);
        break;
      case "paragraph":
        parts.push(`<p>${inlineHtml(block.text)}</p>`);
        break;
      case "bullet":
        parts.push(`<ul>${block.items.map((i) => `<li>${inlineHtml(i)}</li>`).join("")}</ul>`);
        break;
      case "numbered":
        parts.push(`<ol>${block.items.map((i) => `<li>${inlineHtml(i)}</li>`).join("")}</ol>`);
        break;
      case "rule":
        parts.push("<hr />");
        break;
      case "table": {
        const head = block.rows[0] ?? [];
        parts.push(
          `<table><thead><tr>${head.map((c) => `<th>${inlineHtml(c)}</th>`).join("")}</tr></thead><tbody>${block.rows
            .slice(1)
            .map((r) => `<tr>${r.map((c) => `<td>${inlineHtml(c)}</td>`).join("")}</tr>`)
            .join("")}</tbody></table>`,
        );
        break;
      }
    }
  }
  return parts.join("\n");
}

function renderHtml(title: string, content: string): string {
  const trimmed = content.trim();
  if (/^<!doctype html|^<html[\s>]/i.test(trimmed)) {
    return trimmed;
  }
  return `<!doctype html>
<html lang="es">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>${escapeHtml(title)}</title>
<style>
  :root { color-scheme: light; }
  body {
    font-family: -apple-system, "Segoe UI", Roboto, Arial, sans-serif;
    color: #1f2933;
    background: #fdf8f2;
    margin: 0;
    padding: 40px 20px;
  }
  main {
    max-width: 760px;
    margin: 0 auto;
    background: #ffffff;
    border: 1px solid #f0e3d3;
    border-radius: 16px;
    padding: 40px 44px;
    box-shadow: 0 10px 30px rgba(180, 120, 60, 0.08);
  }
  h1, h2, h3, h4 { color: #9a4a17; margin: 1.4em 0 0.5em; line-height: 1.25; }
  h1 { font-size: 1.9em; margin-top: 0; }
  h2 { font-size: 1.4em; }
  h3 { font-size: 1.15em; }
  p { line-height: 1.65; margin: 0.6em 0; }
  ul, ol { line-height: 1.65; padding-left: 1.4em; }
  table { border-collapse: collapse; width: 100%; margin: 1em 0; font-size: 0.95em; }
  th, td { border: 1px solid #e6d8c6; padding: 8px 12px; text-align: left; }
  th { background: #f8efe3; }
  code { background: #f6ede1; border-radius: 4px; padding: 1px 5px; font-size: 0.9em; }
  hr { border: none; border-top: 1px solid #eee2d2; margin: 2em 0; }
  blockquote { border-left: 3px solid #e0a45e; margin: 0.8em 0; padding: 0.2em 1em; color: #5b4a38; }
</style>
</head>
<body>
<main>
${markdownToHtmlBody(content)}
</main>
</body>
</html>`;
}


// --- XLSX generation (CSV/TSV input, genuine Office Open XML workbook) ---

function parseDelimited(content: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let quoted = false;
  const delimiter = content.split("\n", 1)[0]?.includes("\t") ? "\t" : ",";
  for (let i = 0; i < content.length; i += 1) {
    const ch = content[i] ?? "";
    if (ch === '"' && quoted && content[i + 1] === '"') { cell += '"'; i += 1; }
    else if (ch === '"') quoted = !quoted;
    else if (ch === delimiter && !quoted) { row.push(cell); cell = ""; }
    else if ((ch === "\n" || ch === "\r") && !quoted) {
      if (ch === "\r" && content[i + 1] === "\n") i += 1;
      row.push(cell); cell = "";
      if (row.some((value) => value.length > 0)) rows.push(row);
      row = [];
    } else cell += ch;
  }
  row.push(cell);
  if (row.some((value) => value.length > 0)) rows.push(row);
  return rows;
}

function xmlEscape(value: string): string {
  return value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&apos;");
}

function columnName(index: number): string {
  let n = index + 1;
  let name = "";
  while (n > 0) { const remainder = (n - 1) % 26; name = String.fromCharCode(65 + remainder) + name; n = Math.floor((n - 1) / 26); }
  return name;
}

function crc32(bytes: Uint8Array): number {
  let crc = 0xffffffff;
  for (const byte of bytes) {
    crc ^= byte;
    for (let bit = 0; bit < 8; bit += 1) crc = (crc >>> 1) ^ ((crc & 1) ? 0xedb88320 : 0);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function makeZip(files: Array<{ name: string; data: Uint8Array }>): Uint8Array {
  const encoder = new TextEncoder();
  const localParts: Uint8Array[] = [];
  const centralParts: Uint8Array[] = [];
  let offset = 0;
  const u16 = (view: DataView, at: number, value: number) => view.setUint16(at, value, true);
  const u32 = (view: DataView, at: number, value: number) => view.setUint32(at, value, true);
  for (const file of files) {
    const name = encoder.encode(file.name);
    const crc = crc32(file.data);
    const local = new Uint8Array(30 + name.length + file.data.length);
    const lv = new DataView(local.buffer);
    u32(lv, 0, 0x04034b50); u16(lv, 4, 20); u16(lv, 6, 0x0800); u16(lv, 8, 0);
    u32(lv, 14, crc); u32(lv, 18, file.data.length); u32(lv, 22, file.data.length);
    u16(lv, 26, name.length); u16(lv, 28, 0);
    local.set(name, 30); local.set(file.data, 30 + name.length);
    localParts.push(local);
    const central = new Uint8Array(46 + name.length);
    const cv = new DataView(central.buffer);
    u32(cv, 0, 0x02014b50); u16(cv, 4, 20); u16(cv, 6, 20); u16(cv, 8, 0x0800); u16(cv, 10, 0);
    u32(cv, 16, crc); u32(cv, 20, file.data.length); u32(cv, 24, file.data.length);
    u16(cv, 28, name.length); u16(cv, 30, 0); u16(cv, 32, 0); u16(cv, 34, 0); u16(cv, 36, 0);
    u32(cv, 38, 0); u32(cv, 42, offset);
    central.set(name, 46); centralParts.push(central);
    offset += local.length;
  }
  const centralSize = centralParts.reduce((sum, part) => sum + part.length, 0);
  const end = new Uint8Array(22);
  const ev = new DataView(end.buffer);
  u32(ev, 0, 0x06054b50); u16(ev, 8, files.length); u16(ev, 10, files.length);
  u32(ev, 12, centralSize); u32(ev, 16, offset); u16(ev, 20, 0);
  const result = new Uint8Array(offset + centralSize + end.length);
  let cursor = 0;
  for (const part of localParts) { result.set(part, cursor); cursor += part.length; }
  for (const part of centralParts) { result.set(part, cursor); cursor += part.length; }
  result.set(end, cursor);
  return result;
}

function renderXlsx(content: string): Uint8Array {
  const rows = parseDelimited(content);
  if (!rows.length) throw new Error("El XLSX necesita una tabla CSV o TSV con al menos una fila.");
  if (rows.length > 20_000 || rows.reduce((sum, row) => sum + row.length, 0) > 200_000) throw new Error("La tabla supera el límite de filas o celdas para XLSX.");
  const sheetRows = rows.map((row, ri) => {
    const cells = row.map((value, ci) => {
      const ref = `${columnName(ci)}${ri + 1}`;
      return `<c r="${ref}" t="inlineStr"><is><t xml:space="preserve">${xmlEscape(value)}</t></is></c>`;
    }).join("");
    return `<row r="${ri + 1}">${cells}</row>`;
  }).join("");
  const files = [
    { name: "[Content_Types].xml", data: new TextEncoder().encode('<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/></Types>') },
    { name: "_rels/.rels", data: new TextEncoder().encode('<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>') },
    { name: "xl/workbook.xml", data: new TextEncoder().encode('<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="Datos" sheetId="1" r:id="rId1"/></sheets></workbook>') },
    { name: "xl/_rels/workbook.xml.rels", data: new TextEncoder().encode('<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/></Relationships>') },
    { name: "xl/worksheets/sheet1.xml", data: new TextEncoder().encode(`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetData>${sheetRows}</sheetData></worksheet>`) },
  ];
  return makeZip(files);
}

// --- Public API ---

function normalizeKind(filename: string): FileKind {
  const ext = filename.split(".").pop()?.toLowerCase() ?? "";
  if (ext === "docx") return "docx";
  if (ext === "pdf") return "pdf";
  if (ext === "html" || ext === "htm") return "html";
  if (ext === "xlsx") return "xlsx";
  return "plain";
}

export async function generateFileToStorage(
  userId: string,
  threadId: string,
  input: { filename: string; title: string; content: string },
): Promise<GeneratedFileResult> {
  if (typeof input.content !== "string" || input.content.trim().length === 0) {
    throw new Error("El contenido del archivo está vacío");
  }
  if (input.content.length > MAX_CONTENT_LENGTH) {
    throw new Error("El archivo es demasiado grande para generarlo");
  }

  const filename = safeFilename(input.filename || "archivo.txt");
  if (!filename.includes(".")) {
    throw new Error("El nombre del archivo debe incluir su extensión, por ejemplo reporte.docx");
  }
  const ext = filename.split(".").pop()?.toLowerCase() ?? "txt";
  const kind = normalizeKind(filename);
  const title = (input.title || filename.replace(/\.[^.]+$/, "")).slice(0, 120);

  let bytes: Uint8Array;
  let mimeType: string;

  if (kind === "docx") {
    bytes = await renderDocx(title, input.content);
    mimeType = MIME_BY_EXT["docx"] ?? "application/octet-stream";
  } else if (kind === "pdf") {
    bytes = await renderPdf(title, input.content);
    mimeType = MIME_BY_EXT["pdf"] ?? "application/pdf";
  } else if (kind === "html") {
    bytes = new TextEncoder().encode(renderHtml(title, input.content));
    mimeType = MIME_BY_EXT["html"] ?? "text/html; charset=utf-8";
  } else if (kind === "xlsx") {
    bytes = renderXlsx(input.content);
    mimeType = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";
  } else {
    bytes = new TextEncoder().encode(input.content);
    mimeType = MIME_BY_EXT[ext] ?? "application/octet-stream";
  }

  const path = `${userId}/files/${threadId}/${crypto.randomUUID()}-${filename}`;
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { error } = await supabaseAdmin.storage
    .from("media")
    .upload(path, bytes, { contentType: (mimeType.split(";")[0] ?? mimeType).trim() });
  if (error) throw new Error(`No se pudo guardar el archivo: ${error.message}`);

  return { path, filename, title, mimeType, sizeBytes: bytes.byteLength, kind };
}
