'use client';

import { useEffect } from 'react';
import { BlockNoteView } from '@blocknote/mantine';
import { useCreateBlockNote } from '@blocknote/react';

import '@blocknote/core/fonts/inter.css';
import '@blocknote/mantine/style.css';

// ----------------------------------------------------------------------

interface BlockEditorProps {
  initialContent?: string;
  onChange?: (markdown: string) => void;
  editable?: boolean;
  placeholder?: string;
}

export default function BlockEditor({
  initialContent,
  onChange,
  editable = true,
  placeholder,
}: BlockEditorProps) {
  const editor = useCreateBlockNote();

  // Load initial content once
  useEffect(() => {
    if (!initialContent) return;
    (async () => {
      const blocks = await editor.tryParseMarkdownToBlocks(initialContent);
      editor.replaceBlocks(editor.document, blocks);
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [editor]);

  return (
    <BlockNoteView
      editor={editor}
      editable={editable}
      onChange={async () => {
        if (!onChange) return;
        const md = await editor.blocksToMarkdownLossy(editor.document);
        onChange(md);
      }}
      theme="dark"
    />
  );
}
