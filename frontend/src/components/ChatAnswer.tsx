import Markdown from "react-markdown";

export default function ChatAnswer({ content, explanation = false }: { content: string; explanation?: boolean }) {
  return (
    <div className={`text-slate-800 [overflow-wrap:anywhere] [&_strong]:font-semibold ${explanation
      ? "space-y-4 text-[15px] leading-7 [&_strong]:text-violet-800 [&_hr]:border-slate-200"
      : "space-y-3 text-sm leading-6 [&_strong]:text-indigo-950"}`}>
      <Markdown
        skipHtml
        disallowedElements={["img", "a"]}
        unwrapDisallowed
        components={{
          h1: ({ children }) => <h3 className="text-base font-bold">{children}</h3>,
          h2: ({ children }) => <h3 className={explanation ? "border-l-4 border-indigo-500 pl-3 text-base font-bold text-indigo-800" : "text-base font-semibold"}>{children}</h3>,
          h3: ({ children }) => <h4 className="border-l-4 border-teal-500 pl-2 font-bold text-teal-800">{children}</h4>,
          blockquote: ({ children }) => <blockquote className={explanation ? "rounded-r-lg border-l-4 border-amber-500 bg-amber-50 px-4 py-3 text-amber-950 [&_strong]:text-amber-900" : undefined}>{children}</blockquote>,
          ol: ({ children, start }) => <ol start={start} className="list-decimal space-y-1 pl-6 marker:font-semibold marker:text-indigo-600">{children}</ol>,
          ul: ({ children }) => <ul className="list-disc space-y-1 pl-6 marker:text-indigo-600">{children}</ul>,
          pre: ({ children }) => <pre className="overflow-x-auto rounded-xl bg-slate-900 p-4 text-xs leading-5 [&_code]:bg-transparent [&_code]:p-0 [&_code]:text-slate-100">{children}</pre>,
          code: ({ children }) => <code className="rounded bg-indigo-50 px-1 py-0.5 font-mono text-[0.93em] text-indigo-800">{children}</code>,
        }}
      >{content}</Markdown>
    </div>
  );
}
