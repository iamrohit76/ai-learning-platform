import { useRef, useState, type ReactNode } from "react";

const isSafeExternalUrl = (value: string) => {
  try {
    const url = new URL(value);
    return url.protocol === "https:" || url.protocol === "http:";
  } catch {
    return false;
  }
};

const renderInline = (value: string, keyPrefix: string): ReactNode[] =>
  value.split(/(!?\[[^\]]*\]\([^)]+\))/g).map((part, index) => {
    const match = part.match(/^(!?)\[([^\]]*)\]\(([^)]+)\)$/);
    if (!match) return part;

    const [, imageMarker, label, rawUrl] = match;
    const url = rawUrl.trim().replace(/^<|>$/g, "");
    if (!isSafeExternalUrl(url)) return part;

    return imageMarker ? (
      <img
        key={`${keyPrefix}-${index}`}
        src={url}
        alt={label}
        loading="lazy"
        className="my-4 max-h-[28rem] max-w-full rounded-xl object-contain"
      />
    ) : (
      <a
        key={`${keyPrefix}-${index}`}
        href={url}
        target="_blank"
        rel="noopener noreferrer"
        className="font-medium text-indigo-700 underline decoration-indigo-300 underline-offset-2 hover:text-indigo-900"
      >
        {label}
      </a>
    );
  });

const isBlockStart = (line: string) =>
  /^#{1,3}\s/.test(line) ||
  /^```/.test(line) ||
  /^[-*]\s+/.test(line) ||
  /^\d+\.\s+/.test(line);

export function LessonContent({ value }: { value: string }) {
  const lines = value.replace(/\r\n?/g, "\n").split("\n");
  const blocks: ReactNode[] = [];
  let index = 0;

  while (index < lines.length) {
    const line = lines[index];
    if (!line.trim()) {
      index += 1;
      continue;
    }

    if (/^```/.test(line)) {
      const codeLines: string[] = [];
      index += 1;
      while (index < lines.length && !/^```/.test(lines[index])) {
        codeLines.push(lines[index]);
        index += 1;
      }
      if (index < lines.length) index += 1;
      blocks.push(
        <pre key={`code-${blocks.length}`} className="my-4 overflow-x-auto rounded-xl bg-slate-950 p-4 text-sm text-slate-100">
          <code>{codeLines.join("\n")}</code>
        </pre>
      );
      continue;
    }

    const heading = line.match(/^(#{1,3})\s+(.*)$/);
    if (heading) {
      const Heading = `h${heading[1].length}` as "h1" | "h2" | "h3";
      const headingSize = heading[1].length === 1 ? "text-2xl" : heading[1].length === 2 ? "text-xl" : "text-lg";
      blocks.push(
        <Heading key={`heading-${blocks.length}`} className={`my-4 font-bold text-slate-900 ${headingSize}`}>
          {renderInline(heading[2], `heading-${blocks.length}`)}
        </Heading>
      );
      index += 1;
      continue;
    }

    const unordered = line.match(/^[-*]\s+(.*)$/);
    if (unordered) {
      const items: string[] = [];
      while (index < lines.length) {
        const item = lines[index].match(/^[-*]\s+(.*)$/);
        if (!item) break;
        items.push(item[1]);
        index += 1;
      }
      blocks.push(
        <ul key={`ul-${blocks.length}`} className="my-3 list-disc space-y-1 pl-6">
          {items.map((item, itemIndex) => (
            <li key={itemIndex}>{renderInline(item, `ul-${blocks.length}-${itemIndex}`)}</li>
          ))}
        </ul>
      );
      continue;
    }

    const ordered = line.match(/^\d+\.\s+(.*)$/);
    if (ordered) {
      const items: string[] = [];
      while (index < lines.length) {
        const item = lines[index].match(/^\d+\.\s+(.*)$/);
        if (!item) break;
        items.push(item[1]);
        index += 1;
      }
      blocks.push(
        <ol key={`ol-${blocks.length}`} className="my-3 list-decimal space-y-1 pl-6">
          {items.map((item, itemIndex) => (
            <li key={itemIndex}>{renderInline(item, `ol-${blocks.length}-${itemIndex}`)}</li>
          ))}
        </ol>
      );
      continue;
    }

    const paragraph = [line];
    index += 1;
    while (index < lines.length && lines[index].trim() && !isBlockStart(lines[index])) {
      paragraph.push(lines[index]);
      index += 1;
    }
    blocks.push(
      <p key={`paragraph-${blocks.length}`} className="my-3 leading-7 text-slate-700">
        {renderInline(paragraph.join(" "), `paragraph-${blocks.length}`)}
      </p>
    );
  }

  return <div>{blocks}</div>;
}

export function LessonContentEditor({
  value,
  onChange,
  disabled = false,
}: {
  value: string;
  onChange: (value: string) => void;
  disabled?: boolean;
}) {
  const [preview, setPreview] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const insert = (text: string, selectionStartOffset = text.length) => {
    const textarea = textareaRef.current;
    if (!textarea) return;
    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const nextValue = `${value.slice(0, start)}${text}${value.slice(end)}`;
    onChange(nextValue);
    window.requestAnimationFrame(() => {
      textarea.focus();
      const cursor = start + selectionStartOffset;
      textarea.setSelectionRange(cursor, cursor);
    });
  };

  const wrapSelection = (before: string, after = "") => {
    const textarea = textareaRef.current;
    const selected = textarea
      ? value.slice(textarea.selectionStart, textarea.selectionEnd)
      : "";
    const content = selected || "your text";
    insert(`${before}${content}${after}`, before.length + content.length);
  };

  const listSelection = (prefix: string) => {
    const textarea = textareaRef.current;
    const selected = textarea
      ? value.slice(textarea.selectionStart, textarea.selectionEnd)
      : "";
    const content = (selected || "List item")
      .split("\n")
      .map((line) => `${prefix}${line}`)
      .join("\n");
    insert(`${content}\n`, content.length + 1);
  };

  return (
    <section className="overflow-hidden rounded-xl border border-slate-300 bg-white">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-slate-50 p-2">
        <div className="flex flex-wrap gap-1" aria-label="Content formatting">
          <ToolbarButton disabled={disabled || preview} onClick={() => wrapSelection("## ")} label="Heading">H2</ToolbarButton>
          <ToolbarButton disabled={disabled || preview} onClick={() => listSelection("- ")} label="Bulleted list">• List</ToolbarButton>
          <ToolbarButton disabled={disabled || preview} onClick={() => listSelection("1. ")} label="Numbered list">1. List</ToolbarButton>
          <ToolbarButton disabled={disabled || preview} onClick={() => wrapSelection("```\n", "\n```")} label="Code block">&lt;/&gt;</ToolbarButton>
          <ToolbarButton disabled={disabled || preview} onClick={() => wrapSelection("[", "](https://example.com)")} label="External link">Link</ToolbarButton>
          <ToolbarButton disabled={disabled || preview} onClick={() => insert("![Image description](https://example.com/image.png)\n")} label="Image">Image</ToolbarButton>
        </div>
        <div className="flex rounded-lg bg-white p-0.5 ring-1 ring-slate-200">
          <button type="button" onClick={() => setPreview(false)} className={`rounded-md px-3 py-1.5 text-xs font-semibold ${!preview ? "bg-indigo-600 text-white" : "text-slate-600"}`}>Write</button>
          <button type="button" onClick={() => setPreview(true)} className={`rounded-md px-3 py-1.5 text-xs font-semibold ${preview ? "bg-indigo-600 text-white" : "text-slate-600"}`}>Preview</button>
        </div>
      </div>
      {preview ? (
        <div className="min-h-56 p-4 text-sm" aria-label="Lesson content preview">
          {value.trim() ? <LessonContent value={value} /> : <p className="text-slate-400">Nothing to preview yet.</p>}
        </div>
      ) : (
        <textarea
          ref={textareaRef}
          aria-label="Lesson content"
          maxLength={100000}
          rows={12}
          value={value}
          disabled={disabled}
          onChange={(event) => onChange(event.target.value)}
          placeholder={"Write lesson content. Use the toolbar or Markdown for headings, lists, code, links, and images."}
          className="min-h-56 w-full resize-y p-4 font-mono text-sm leading-6 outline-none disabled:bg-slate-50"
        />
      )}
      <p className="border-t border-slate-100 px-4 py-2 text-xs text-slate-500">
        Markdown-style text is rendered safely; HTML and unsafe link schemes are not executed.
      </p>
    </section>
  );
}

function ToolbarButton({
  children,
  label,
  onClick,
  disabled,
}: {
  children: ReactNode;
  label: string;
  onClick: () => void;
  disabled: boolean;
}) {
  return (
    <button
      type="button"
      title={label}
      aria-label={label}
      disabled={disabled}
      onClick={onClick}
      className="rounded-md px-2 py-1.5 text-xs font-semibold text-slate-700 hover:bg-indigo-50 hover:text-indigo-700 disabled:opacity-50"
    >
      {children}
    </button>
  );
}
