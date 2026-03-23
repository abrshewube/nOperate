import { useEffect } from 'react';
import { EditorContent, useEditor } from '@tiptap/react';
import Link from '@tiptap/extension-link';
import Placeholder from '@tiptap/extension-placeholder';
import { Table, TableCell, TableHeader, TableRow } from '@tiptap/extension-table';
import TextAlign from '@tiptap/extension-text-align';
import Underline from '@tiptap/extension-underline';
import StarterKit from '@tiptap/starter-kit';

const btn =
  'rounded px-2 py-1 text-xs font-semibold text-stone-700 hover:bg-amber-100/80 disabled:opacity-40';
const active = (on) => (on ? 'bg-amber-200/90 text-amber-950' : '');

/** Light cleanup of Word/Office HTML before ProseMirror parses pasted content */
function sanitizePastedHtml(html) {
  if (!html || typeof html !== 'string') return html;
  return html
    .replace(/<o:p>\s*<\/o:p>/gi, '')
    .replace(/<\/?o:p[^>]*>/gi, '')
    .replace(/\sclass="Mso[^"]*"/gi, '')
    .replace(/\sstyle="[^"]*mso-[^"]*;?[^"]*"/gi, '')
    .replace(/<!--\[if[^>]*>[\s\S]*?<!\[endif\]-->/gi, '');
}

/**
 * Rich text for training blocks — TipTap, React 19–safe, tables/underline/align for Word-like paste.
 */
export function RichTextBlockEditor({ value, onChange }) {
  const editor = useEditor({
    immediatelyRender: false,
    extensions: [
      StarterKit.configure({
        heading: { levels: [2, 3, 4] },
      }),
      Underline,
      TextAlign.configure({
        types: ['heading', 'paragraph'],
      }),
      Table.configure({
        resizable: false,
        HTMLAttributes: {
          class: 'training-table border-collapse border border-stone-300 text-sm',
        },
      }),
      TableRow,
      TableHeader,
      TableCell,
      Link.configure({ openOnClick: false, autolink: true }),
      Placeholder.configure({
        placeholder: 'Write here or paste from Word — tables, lists, and basic formatting are kept.',
      }),
    ],
    content: value || '',
    editorProps: {
      attributes: {
        class:
          'tiptap-content focus:outline-none min-h-[160px] max-w-none px-3 py-2 text-sm text-stone-900',
      },
      transformPastedHTML(html) {
        return sanitizePastedHtml(html);
      },
    },
    onUpdate: ({ editor: ed }) => {
      onChange(ed.getHTML());
    },
  });

  useEffect(() => {
    if (!editor) return;
    const html = value || '';
    if (html === editor.getHTML()) return;
    editor.commands.setContent(html, false);
  }, [editor, value]);

  if (!editor) {
    return <div className="min-h-[160px] rounded-xl border border-stone-200 bg-stone-50" />;
  }

  return (
    <div className="tiptap-editor-wrap overflow-hidden rounded-xl border border-stone-200 bg-white shadow-sm">
      <div className="flex flex-wrap gap-0.5 border-b border-stone-100 bg-gradient-to-r from-amber-50/40 to-stone-50/30 px-2 py-2">
        <span className="mr-1 self-center text-[10px] font-bold uppercase tracking-wider text-stone-400">
          Format
        </span>
        <button
          type="button"
          className={`${btn} ${active(editor.isActive('bold'))}`}
          onClick={() => editor.chain().focus().toggleBold().run()}
        >
          B
        </button>
        <button
          type="button"
          className={`${btn} ${active(editor.isActive('italic'))}`}
          onClick={() => editor.chain().focus().toggleItalic().run()}
        >
          I
        </button>
        <button
          type="button"
          className={`${btn} ${active(editor.isActive('underline'))}`}
          onClick={() => editor.chain().focus().toggleUnderline().run()}
        >
          U
        </button>
        <button
          type="button"
          className={`${btn} ${active(editor.isActive('strike'))}`}
          onClick={() => editor.chain().focus().toggleStrike().run()}
        >
          S
        </button>
        <span className="mx-0.5 w-px self-stretch bg-stone-200" aria-hidden />
        <button
          type="button"
          className={`${btn} ${active(editor.isActive({ textAlign: 'left' }))}`}
          onClick={() => editor.chain().focus().setTextAlign('left').run()}
        >
          ⟸
        </button>
        <button
          type="button"
          className={`${btn} ${active(editor.isActive({ textAlign: 'center' }))}`}
          onClick={() => editor.chain().focus().setTextAlign('center').run()}
        >
          ≡
        </button>
        <button
          type="button"
          className={`${btn} ${active(editor.isActive({ textAlign: 'right' }))}`}
          onClick={() => editor.chain().focus().setTextAlign('right').run()}
        >
          ⟹
        </button>
        <span className="mx-0.5 w-px self-stretch bg-stone-200" aria-hidden />
        <button
          type="button"
          className={`${btn} ${active(editor.isActive('heading', { level: 2 }))}`}
          onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()}
        >
          H2
        </button>
        <button
          type="button"
          className={`${btn} ${active(editor.isActive('heading', { level: 3 }))}`}
          onClick={() => editor.chain().focus().toggleHeading({ level: 3 }).run()}
        >
          H3
        </button>
        <button
          type="button"
          className={`${btn} ${active(editor.isActive('heading', { level: 4 }))}`}
          onClick={() => editor.chain().focus().toggleHeading({ level: 4 }).run()}
        >
          H4
        </button>
        <span className="mx-0.5 w-px self-stretch bg-stone-200" aria-hidden />
        <button
          type="button"
          className={`${btn} ${active(editor.isActive('bulletList'))}`}
          onClick={() => editor.chain().focus().toggleBulletList().run()}
        >
          •
        </button>
        <button
          type="button"
          className={`${btn} ${active(editor.isActive('orderedList'))}`}
          onClick={() => editor.chain().focus().toggleOrderedList().run()}
        >
          1.
        </button>
        <button
          type="button"
          className={`${btn} ${active(editor.isActive('blockquote'))}`}
          onClick={() => editor.chain().focus().toggleBlockquote().run()}
        >
          &ldquo;
        </button>
        <button
          type="button"
          className={`${btn} ${active(editor.isActive('codeBlock'))}`}
          onClick={() => editor.chain().focus().toggleCodeBlock().run()}
        >
          {'</>'}
        </button>
        <span className="mx-0.5 w-px self-stretch bg-stone-200" aria-hidden />
        <button
          type="button"
          className={btn}
          onClick={() =>
            editor.chain().focus().insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run()
          }
        >
          Table
        </button>
        <button type="button" className={btn} onClick={() => editor.chain().focus().undo().run()} disabled={!editor.can().undo()}>
          ↶
        </button>
        <button type="button" className={btn} onClick={() => editor.chain().focus().redo().run()} disabled={!editor.can().redo()}>
          ↷
        </button>
      </div>
      <EditorContent editor={editor} />
    </div>
  );
}
