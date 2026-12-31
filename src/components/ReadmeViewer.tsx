import { useMemo, useState } from 'react';
import { parseReadme, type ReadmeBlock } from '../utils/readme';

type ViewMode = 'rendered' | 'raw';

interface ReadmeViewerProps {
  markdown: string;
  fileName?: string;
}

function renderBlock(block: ReadmeBlock, index: number) {
  switch (block.type) {
    case 'heading': {
      if (block.level === 1) {
        return (
          <h1
            key={index}
            className="font-display text-[clamp(2.25rem,4vw,3.5rem)] font-medium leading-[1.08] tracking-[-0.025em] text-[#141413] [text-wrap:balance]"
          >
            {block.text}
          </h1>
        );
      }
      if (block.level === 2) {
        return (
          <h2
            key={index}
            className="mt-8 font-display text-2xl font-medium tracking-[-0.015em] text-[#141413]"
          >
            {block.text}
          </h2>
        );
      }
      return (
        <h3
          key={index}
          className="mt-6 text-lg font-semibold text-[#141413]"
        >
          {block.text}
        </h3>
      );
    }
    case 'paragraph':
      return (
        <p
          key={index}
          className="mt-5 max-w-[65ch] text-lg leading-[1.7] text-[#3F3E3B]"
        >
          {block.text}
        </p>
      );
    case 'list': {
      const ListTag = block.ordered ? 'ol' : 'ul';
      const listClass = block.ordered ? 'list-decimal' : 'list-disc';
      return (
        <ListTag
          key={index}
          className={`mt-4 space-y-2 pl-6 text-base leading-relaxed text-[#3F3E3B] ${listClass}`}
        >
          {block.items.map((item, itemIdx) => (
            <li key={itemIdx}>{item}</li>
          ))}
        </ListTag>
      );
    }
    case 'code':
      return (
        <pre
          key={index}
          className="mt-5 overflow-x-auto rounded-lg border border-[#E7E5E0] bg-[#FAF9F6] p-4 font-mono text-sm leading-6 text-[#141413]"
        >
          <code>{block.content}</code>
        </pre>
      );
    case 'hr':
      return <hr key={index} className="my-8 border-[#E7E5E0]" />;
  }
}

export function ReadmeViewer({
  markdown,
  fileName = 'README.md',
}: ReadmeViewerProps) {
  const [viewMode, setViewMode] = useState<ViewMode>('rendered');
  const [copied, setCopied] = useState(false);

  const parsed = useMemo(() => parseReadme(markdown), [markdown]);

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(markdown);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      const textarea = document.createElement('textarea');
      textarea.value = markdown;
      textarea.setAttribute('readonly', 'true');
      textarea.style.position = 'absolute';
      textarea.style.left = '-9999px';
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    }
  }

  return (
    <div className="min-h-screen bg-[#FAF9F6] text-[#141413] flex flex-col">
      <header className="w-full border-b border-[#E7E5E0] bg-[#FAF9F6]/90 backdrop-blur-sm">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-8 px-6 py-4">
          <a
            href="#document"
            className="font-display text-xl font-medium tracking-[-0.02em] text-[#141413] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#2563EB]"
          >
            {parsed.title}
          </a>

          <nav
            aria-label="Document sections"
            className="hidden sm:flex items-center gap-6 text-sm text-[#575550]"
          >
            <a
              href="#document"
              className="hover:text-[#141413] transition-colors whitespace-nowrap shrink-0"
            >
              Document
            </a>
            <a
              href="#details"
              className="hover:text-[#141413] transition-colors whitespace-nowrap shrink-0"
            >
              Details
            </a>
          </nav>

          <button
            type="button"
            onClick={handleCopy}
            className="min-h-[40px] rounded-lg bg-[#141413] px-4 py-2 text-sm font-medium text-[#FAF9F6] transition-colors duration-150 hover:bg-[#2C2B29] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2563EB] whitespace-nowrap shrink-0 cursor-pointer"
          >
            {copied ? 'Copied' : 'Copy README'}
          </button>
        </div>
      </header>

      <main
        id="document"
        className="mx-auto flex w-full max-w-5xl flex-1 flex-col justify-center px-6 py-12 sm:py-16"
      >
        <article className="rounded-xl border border-[#E7E5E0] bg-white">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E7E5E0] px-6 py-4 sm:px-10">
            <div className="flex items-center gap-2 text-xs text-[#6B6963] tabular-nums">
              <span className="font-mono text-[#141413]">{fileName}</span>
              <span aria-hidden="true">·</span>
              <span>
                {parsed.stats.lineCount}{' '}
                {parsed.stats.lineCount === 1 ? 'line' : 'lines'}
              </span>
              <span aria-hidden="true">·</span>
              <span>
                {parsed.stats.wordCount}{' '}
                {parsed.stats.wordCount === 1 ? 'word' : 'words'}
              </span>
            </div>

            <div
              role="group"
              aria-label="View mode"
              className="inline-flex items-center rounded-lg bg-[#F3F1EC] p-1"
            >
              <button
                type="button"
                aria-pressed={viewMode === 'rendered'}
                onClick={() => setViewMode('rendered')}
                className={`min-h-[36px] rounded-md px-3.5 py-1.5 text-xs font-medium transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#2563EB] ${
                  viewMode === 'rendered'
                    ? 'bg-white text-[#141413] shadow-xs'
                    : 'text-[#575550] hover:text-[#141413]'
                }`}
              >
                Rendered
              </button>
              <button
                type="button"
                aria-pressed={viewMode === 'raw'}
                onClick={() => setViewMode('raw')}
                className={`min-h-[36px] rounded-md px-3.5 py-1.5 text-xs font-medium transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#2563EB] ${
                  viewMode === 'raw'
                    ? 'bg-white text-[#141413] shadow-xs'
                    : 'text-[#575550] hover:text-[#141413]'
                }`}
              >
                Raw
              </button>
            </div>
          </div>

          <div className="px-6 py-12 sm:px-10 sm:py-16">
            {viewMode === 'rendered' ? (
              parsed.blocks.length > 0 ? (
                <div>{parsed.blocks.map((block, idx) => renderBlock(block, idx))}</div>
              ) : (
                <p className="text-base text-[#6B6963]">
                  This README file is currently empty.
                </p>
              )
            ) : (
              <div
                aria-label="Raw markdown source"
                className="overflow-x-auto font-mono text-sm leading-7 text-[#141413]"
              >
                <table className="w-full border-collapse">
                  <tbody>
                    {parsed.lines.map((line, index) => (
                      <tr key={index}>
                        <td className="w-10 select-none pr-4 text-right align-top text-xs text-[#8A8780] tabular-nums">
                          {index + 1}
                        </td>
                        <td className="whitespace-pre-wrap break-words">
                          {line || ' '}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </article>

        <section
          id="details"
          aria-label="Repository details"
          className="mt-10 grid grid-cols-1 gap-6 border-t border-[#E7E5E0] pt-8 sm:grid-cols-3"
        >
          <div>
            <h2 className="text-xs font-medium text-[#6B6963]">Repository</h2>
            <p className="mt-1.5 text-sm font-medium text-[#141413]">
              {parsed.title}
            </p>
          </div>
          <div>
            <h2 className="text-xs font-medium text-[#6B6963]">Source File</h2>
            <p className="mt-1.5 font-mono text-sm text-[#141413]">
              /{fileName}
            </p>
          </div>
          <div>
            <h2 className="text-xs font-medium text-[#6B6963]">Size</h2>
            <p className="mt-1.5 text-sm text-[#141413] tabular-nums">
              {parsed.stats.charCount} bytes
            </p>
          </div>
        </section>
      </main>

      <footer className="border-t border-[#E7E5E0] py-6">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-6 text-xs text-[#6B6963]">
          <span>{parsed.title}</span>
          <span>UTF-8 · Markdown</span>
        </div>
      </footer>
    </div>
  );
}
