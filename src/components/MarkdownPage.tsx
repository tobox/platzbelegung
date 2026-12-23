import fs from "node:fs";
import path from "node:path";
import Markdown, { type Components } from "react-markdown";
import remarkGfm from "remark-gfm";

/**
 * Rendert eine Markdown-Datei aus src/content.
 * - "# Titel" wird zur Seitenüberschrift
 * - jeder "## Abschnitt" wird eine eigene Karte (Anker = Überschrift als Slug, z. B. #neuer-spieler-tsv-auerbach)
 * - "> Zitat" wird als gelber Hinweiskasten dargestellt
 * - externe Links öffnen in neuem Tab
 * - "<br>" wird ein Zeilenumbruch (z. B. in Tabellenzellen), sonstiges HTML wird nicht ausgewertet
 */
export function readContent(file: string) {
  return fs.readFileSync(path.join(process.cwd(), "src/content", file), "utf8");
}

export const slug = (s: string) =>
  s
    .toLowerCase()
    .replace(/ä/g, "ae").replace(/ö/g, "oe").replace(/ü/g, "ue").replace(/ß/g, "ss")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

const components: Components = {
  a: ({ href = "", children }) => {
    const ext = /^https?:/.test(href);
    return (
      <a
        href={href}
        {...(ext ? { target: "_blank", rel: "noopener noreferrer" } : {})}
        className="font-medium text-brand-700 underline decoration-brand-700/30 underline-offset-2 hover:decoration-brand-700"
      >
        {children}
        {ext && " ↗"}
      </a>
    );
  },
  h3: ({ children }) => <h3 className="mt-4 mb-1 font-semibold first:mt-0">{children}</h3>,
  p: ({ children }) => <p className="text-sm leading-relaxed text-slate-700">{children}</p>,
  ul: ({ children }) => <ul className="list-disc space-y-1.5 pl-5 text-sm leading-relaxed text-slate-700">{children}</ul>,
  ol: ({ children }) => <ol className="list-decimal space-y-1.5 pl-5 text-sm leading-relaxed text-slate-700 marker:font-semibold marker:text-brand-700">{children}</ol>,
  blockquote: ({ children }) => (
    <div className="space-y-1 rounded-md border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900 [&_p]:text-amber-900">{children}</div>
  ),
  table: ({ children }) => (
    <div className="overflow-x-auto">
      <table className="w-full border-collapse text-sm">{children}</table>
    </div>
  ),
  th: ({ children }) => <th className="border-b border-slate-200 p-2 text-left align-bottom">{children}</th>,
  td: ({ children }) => <td className="border-b border-slate-100 p-2 align-top">{children}</td>,
  code: ({ children }) => <code className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-xs">{children}</code>,
  hr: () => <hr className="border-slate-200" />,
};

type MdNode = { type: string; value?: string; children?: MdNode[] };

const remarkBr = () => (tree: MdNode) => {
  const visit = (node: MdNode) => {
    for (const c of node.children ?? []) {
      if (c.type === "html" && /^<br\s*\/?>$/i.test(c.value ?? "")) {
        c.type = "break";
        delete c.value;
      } else visit(c);
    }
  };
  visit(tree);
};

const Md = ({ text }: { text: string }) => (
  <div className="space-y-3">
    <Markdown remarkPlugins={[remarkGfm, remarkBr]} components={components}>
      {text}
    </Markdown>
  </div>
);

export function MarkdownPage({ file }: { file: string }) {
  const src = readContent(file).replace(/\r\n/g, "\n").replace(/<!--[\s\S]*?-->/g, "");
  const [head, ...sections] = src.split(/^## /m);
  const title = head.match(/^# (.+)$/m)?.[1];
  const intro = head.replace(/^# .+$/m, "").trim();

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      {title && <h1 className="border-b-2 border-brand-700 pb-1 text-xl font-bold tracking-tight">{title}</h1>}
      {intro && <Md text={intro} />}
      {sections.map((s) => {
        const nl = s.indexOf("\n");
        const heading = (nl < 0 ? s : s.slice(0, nl)).trim();
        const body = nl < 0 ? "" : s.slice(nl + 1).trim();
        return (
          <section key={heading} id={slug(heading)} className="card scroll-mt-4 p-5">
            <h2 className="mb-3 text-base font-semibold">{heading}</h2>
            <Md text={body} />
          </section>
        );
      })}
    </div>
  );
}
