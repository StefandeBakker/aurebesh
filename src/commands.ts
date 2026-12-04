import { SAFE_COLOR } from './colors';
import { setListStyle } from './lists';
import { currentColumns, setColumns } from './columns';
import { currentDirection, setDirection } from './direction';
import { currentLink, isInlineCode, setLink, toggleInlineCode } from './inline';
import { canIndent, indent } from './indent';
import { isTaskList, toggleTaskList } from './tasks';
import { setDecoration } from './decoration';
import type { LineStyle } from './decoration';
import { clearInline } from './clearformat';
import { setWeight } from './weight';
import { setFontSize } from './fontsize';
import { setCodeLanguage } from './codeblock';
import type { InlineKind } from './clearformat';
import { insertImage, insertVideo, insertVideoFile, setImageAlign, setImageAlt, setImageWidth } from './media';
import { addColumn, addRow, canMerge, canMoveCurrent, canSplit, cellProperty, copyColumns, copyRows, deleteColumn, deleteRow, deleteTable, hasCaption, hasCopied, insertTable, mergeCells, moveCurrent, pasteColumns, pasteRows, setCellBorder, setCellProperty, setColumnWidth, setTableAlign, setTableWidth, splitCell, toggleCaption, toggleCellProperty, toggleHeaderRow } from './table';

/** Shown in a second toolbar row while the cursor is inside a table. */
export const TABLE_TOOLS = ['tableHeader', 'tableRowAdd', 'tableColAdd', 'tableRowDel', 'tableColDel', 'tableRowCopy', 'tableRowPaste', 'tableColCopy', 'tableColPaste', 'tableRowUp', 'tableRowDown', 'tableColLeft', 'tableColRight', 'tableMerge', 'tableSplit', 'tableDel'];
/** The look of the selected cells and the caption, also in that row: the colour pickers and the border width are built by the editor. */
export const CELL_TOOLS = ['cellAlignLeft', 'cellAlignCenter', 'cellAlignRight', 'cellAlignTop', 'cellAlignMiddle', 'cellAlignBottom', 'tableCaption'];

export interface CommandDef {
  name: string;
  /** The text on the button, when it has no icon. */
  label: string;
  /** The name of its icon (see icons.ts): drawn instead of the label. The tooltip and the accessible name stay the title. */
  icon?: string;
  title: string;
  /** Runs the command on the current selection. */
  run: (arg?: string, extra?: string) => void;
  /** The command changes the DOM itself: the editor keeps it in its own history, so that undo and redo take it back (see history.ts). */
  domEdit?: boolean;
  /** Whether the command is active at the current selection. */
  isActive?: () => boolean;
  /** Whether the command can do anything at the current selection; the button is disabled when not. */
  isEnabled?: () => boolean;
}

const exec = (cmd: string, value?: string) => document.execCommand(cmd, false, value);
/** Superscript and subscript do not go together: where a browser leaves both on, the other one is taken away. */
const exclusive = (cmd: string, other: string) => {
  document.execCommand(cmd);
  if (document.queryCommandState(cmd) && document.queryCommandState(other)) document.execCommand(other);
};
const state = (cmd: string) => {
  try {
    return document.queryCommandState(cmd);
  } catch {
    return false;
  }
};
const isBlock = (tag: string) => () => {
  try {
    return document.queryCommandValue('formatBlock').toLowerCase() === tag;
  } catch {
    return false;
  }
};
const toggleBlock = (tag: string) => () => exec('formatBlock', isBlock(tag)() ? 'p' : tag);

/**
 * Runs a command with `styleWithCSS` on (so it produces <span style="..."> / text-align instead of <font>/align),
 * and switches it off again. Leaving it on makes later commands such as Bold emit
 * <span style="font-weight: bold">, which the sanitizer would then strip.
 */
const withCss = (fn: () => void) => {
  exec('styleWithCSS', 'true');
  try {
    fn();
  } finally {
    exec('styleWithCSS', 'false');
  }
};

const align = (name: string, label: string, title: string, command: string): CommandDef => ({
  name,
  icon: name,
  label,
  title,
  run: () => withCss(() => exec(command)),
  isActive: () => state(command),
});

export const COMMANDS: Record<string, CommandDef> = {
  bold: { name: 'bold', label: 'B', title: 'Bold', run: () => exec('bold'), isActive: () => state('bold') },
  italic: { name: 'italic', label: 'I', title: 'Italic', run: () => exec('italic'), isActive: () => state('italic') },
  underline: { name: 'underline', label: 'U', title: 'Underline', run: () => exec('underline'), isActive: () => state('underline') },
  strike: { name: 'strike', label: 'S', title: 'Strikethrough', run: () => exec('strikeThrough'), isActive: () => state('strikeThrough') },
  code: { name: 'code', icon: 'code', label: '</>', title: 'Inline code', run: toggleInlineCode, isActive: isInlineCode, domEdit: true },
  sup: { name: 'sup', label: 'x²', title: 'Superscript', run: () => exclusive('superscript', 'subscript'), isActive: () => state('superscript') },
  sub: { name: 'sub', label: 'x₂', title: 'Subscript', run: () => exclusive('subscript', 'superscript'), isActive: () => state('subscript') },
  h1: { name: 'h1', label: 'H1', title: 'Heading 1', run: toggleBlock('h1'), isActive: isBlock('h1') },
  h2: { name: 'h2', label: 'H2', title: 'Heading 2', run: toggleBlock('h2'), isActive: isBlock('h2') },
  /** Not in the default toolbar; reachable with Mod+Alt+3 and the `### ` Markdown shortcut. */
  h3: { name: 'h3', label: 'H3', title: 'Heading 3', run: toggleBlock('h3'), isActive: isBlock('h3') },
  /** The deeper levels are in the dropdown of the headings; Mod+Alt+4 to 6 and the `#### ` Markdown shortcuts make them too. */
  h4: { name: 'h4', label: 'H4', title: 'Heading 4', run: toggleBlock('h4'), isActive: isBlock('h4') },
  h5: { name: 'h5', label: 'H5', title: 'Heading 5', run: toggleBlock('h5'), isActive: isBlock('h5') },
  h6: { name: 'h6', label: 'H6', title: 'Heading 6', run: toggleBlock('h6'), isActive: isBlock('h6') },
  /** The headings in one dropdown (see `buildHeadingPicker`): `exec('heading', 'h2')` makes the paragraph one, `'p'` makes it text again. */
  heading: {
    name: 'heading',
    icon: 'heading',
    label: 'H',
    title: 'Heading',
    run: (level) => {
      if (level === 'p') exec('formatBlock', 'p');
      else if (/^h[1-6]$/.test(level ?? '')) COMMANDS[level!].run();
    },
    isActive: () => ['h1', 'h2', 'h3', 'h4', 'h5', 'h6'].some((l) => isBlock(l)()),
  },
  quote: { name: 'quote', icon: 'quote', label: '❝', title: 'Quote', run: toggleBlock('blockquote'), isActive: isBlock('blockquote') },
  codeblock: { name: 'codeblock', icon: 'codeblock', label: '{ }', title: 'Code block', run: toggleBlock('pre'), isActive: isBlock('pre') },
  hr: { name: 'hr', icon: 'hr', label: '―', title: 'Horizontal line', run: () => exec('insertHorizontalRule') },
  /** An emoji picker, built by the editor; `exec('emoji', '😀')` puts one in the text. */
  emoji: { name: 'emoji', icon: 'smile', label: '☺', title: 'Emoji', run: (char) => char && exec('insertText', char) },
  /** The look of an underline: the kind of line and a colour. Built by the editor as a picker. */
  underlineStyle: {
    name: 'underlineStyle',
    icon: 'underlineStyle',
    label: 'U=',
    title: 'Underline style',
    domEdit: true,
    run: (arg, extra) => (arg === 'color' ? setDecoration('underline', { color: extra || null }) : setDecoration('underline', { style: (arg || 'solid') as LineStyle })),
  },
  /** The look of a strikethrough: a single or a double line, and a colour. Built by the editor as a picker. */
  strikeStyle: {
    name: 'strikeStyle',
    icon: 'strikeStyle',
    label: 'S=',
    title: 'Strikethrough style',
    domEdit: true,
    run: (arg, extra) => (arg === 'color' ? setDecoration('strike', { color: extra || null }) : setDecoration('strike', { style: arg === 'double' ? 'double' : 'solid' })),
  },
  task: { name: 'task', icon: 'task', label: '☑', title: 'Task list', run: () => toggleTaskList(), isActive: () => isTaskList() },
  /** The look of the marker of the list (a disc, a circle, a square). Built by the editor as a dropdown; next to `ul` in the toolbar it is the arrow of that button. */
  ulStyle: { name: 'ulStyle', icon: 'ul', label: '•', title: 'Bullet style', domEdit: true, run: (style) => setListStyle('ul', style ?? '') },
  /** The look of the numbers of the list (numbers, letters, Roman numerals). */
  olStyle: { name: 'olStyle', icon: 'ol', label: '1.', title: 'Numbering style', domEdit: true, run: (style) => setListStyle('ol', style ?? '') },
  ul: { name: 'ul', icon: 'ul', label: '• List', title: 'Bullet list', run: () => exec('insertUnorderedList'), isActive: () => state('insertUnorderedList') },
  ol: { name: 'ol', icon: 'ol', label: '1. List', title: 'Numbered list', run: () => exec('insertOrderedList'), isActive: () => state('insertOrderedList') },
  alignLeft: align('alignLeft', '≡', 'Align left', 'justifyLeft'),
  alignCenter: align('alignCenter', '≣', 'Align center', 'justifyCenter'),
  alignRight: align('alignRight', '≢', 'Align right', 'justifyRight'),
  alignJustify: align('alignJustify', '☰', 'Justify', 'justifyFull'),
  /** Not in the default toolbar: paragraphs already find their own direction; these force one (a second click goes back to automatic). */
  ltr: { name: 'ltr', icon: 'ltr', label: '¶→', title: 'Left to right', run: () => setDirection('ltr'), isActive: () => currentDirection() === 'ltr' },
  rtl: { name: 'rtl', icon: 'rtl', label: '←¶', title: 'Right to left', run: () => setDirection('rtl'), isActive: () => currentDirection() === 'rtl' },
  /** run(url): set or change the link; an empty url removes it. */
  link: { name: 'link', icon: 'link', label: 'Link', title: 'Link', run: (url) => setLink(url ?? ''), isActive: () => !!currentLink(), domEdit: true },
  font: {
    name: 'font',
    label: 'Font',
    title: 'Font',
    run: (family) => {
      if (family) withCss(() => exec('fontName', family));
    },
  },
  /** run('1'..'4'): newspaper-style columns for the selected blocks (1 removes them). */
  columns: {
    name: 'columns',
    label: 'Columns',
    title: 'Columns',
    run: (count) => setColumns(Number(count) || 1),
    isActive: () => currentColumns() > 1,
  },
  indent: { name: 'indent', icon: 'indent', label: '→', title: 'Indent', run: () => indent(1), isEnabled: () => canIndent(1) },
  outdent: { name: 'outdent', icon: 'outdent', label: '←', title: 'Outdent', run: () => indent(-1), isEnabled: () => canIndent(-1) },
  /** A picker of the callout types that puts the blocks of the selection in one, or takes it away; built by the editor. */
  callout: { name: 'callout', icon: 'callout', label: '!', title: 'Callout', run: () => {} },
  /** Shows and hides the sidebar, with all the panels that there are (layout, blocks, and those of plugins); handled by the editor. */
  sidebar: { name: 'sidebar', icon: 'sidebar', label: '▤', title: 'Sidebar', run: () => {} },
  /** Opens and closes the panel with the building blocks; handled by the editor. */
  blocks: { name: 'blocks', icon: 'blocks', label: '▦', title: 'Building blocks', run: () => {} },
  /** Takes the row that has the caret away (the tools of a row are built by the editor). */
  rowDelete: { name: 'rowDelete', icon: 'trash', label: 'Delete row', title: 'Delete row layout', run: () => {} },
  /** Switches suggestion mode on and off (the `suggestions` option); handled by the editor. */
  suggest: { name: 'suggest', icon: 'suggest', label: '✎', title: 'Suggest changes', run: () => {} },
  /** Opens and closes the panel with the suggestions beside the text; handled by the editor. */
  suggestions: { name: 'suggestions', icon: 'suggestions', label: '≡', title: 'Changes', run: () => {} },
  /** Starts a comment on the selected text (the `comments` option); handled by the editor. */
  comment: { name: 'comment', icon: 'comment', label: '💬', title: 'Add comment', run: () => {}, isEnabled: () => !!document.getSelection() && !document.getSelection()!.isCollapsed },
  /** Opens and closes the panel with the comments beside the text; handled by the editor. */
  comments: { name: 'comments', icon: 'comments', label: '☰', title: 'Comments', run: () => {} },
  /** Opens and closes the layout panel beside the text; handled by the editor. */
  layout: { name: 'layout', icon: 'layout', label: '⚙', title: 'Layout', run: () => {} },
  /** A button that makes the editor fill the window and back; handled by the editor, which owns the view. */
  fullscreen: { name: 'fullscreen', icon: 'fullscreen', label: '⛶', title: 'Full screen', run: () => {} },
  /** A button that turns the sheet to landscape and back; like `page` it is handled by the editor. */
  orientation: { name: 'orientation', icon: 'landscape', label: '▭', title: 'Landscape', run: () => {} },
  /** A select in the toolbar, not in the default one; it is handled by the editor (`setPage`), since the format belongs to the editor, not the selection. */
  page: { name: 'page', label: 'Page', title: 'Page format', run: () => {} },
  /** run('14'): the size in points (8 and up), run('default'): the sizes go. run('1'..'7') is one of the seven size steps of the browser (small .. huge). */
  size: {
    name: 'size',
    label: 'Size',
    title: 'Size',
    domEdit: true,
    run: (value) => {
      if (!value) return;
      if (/^[1-7]$/.test(value)) withCss(() => exec('fontSize', value));
      else if (value === 'default') setFontSize(null);
      else if (Number.isFinite(Number(value)) && Number(value) >= 8 && Number(value) <= 200) setFontSize(Number(value));
    },
  },
  color: {
    name: 'color',
    icon: 'textColor',
    label: 'A',
    title: 'Text color',
    run: (value) => {
      if (value && SAFE_COLOR.test(value)) withCss(() => exec('foreColor', value));
    },
  },
  highlight: {
    name: 'highlight',
    icon: 'highlight',
    label: 'ab',
    title: 'Highlight color',
    run: (value) => {
      if (value && SAFE_COLOR.test(value)) withCss(() => exec('hiliteColor', value));
    },
  },
  image: { name: 'image', icon: 'image', label: '🖼', title: 'Image', run: (url, alt) => url && insertImage(url, alt) },
  video: { name: 'video', icon: 'video', label: '▶', title: 'Video', run: (url) => url && insertVideo(url) },
  /** Not a toolbar item: used after an upload, when the URL may have no file extension. */
  videoFile: { name: 'videoFile', label: '', title: 'Video file', run: (url) => url && insertVideoFile(url) },
  /** Not toolbar items: used by the image tools row, they act on the selected image. */
  imageWidth: { name: 'imageWidth', label: '', title: 'Image width', run: (percent) => setImageWidth(percent ?? '') },
  imageAlign: { name: 'imageAlign', label: '', title: 'Image alignment', run: (where) => setImageAlign(where ?? '') },
  imageAlt: { name: 'imageAlt', label: '', title: 'Alt text', run: (alt) => setImageAlt(alt ?? '') },
  table: {
    name: 'table',
    icon: 'table',
    label: '▦',
    title: 'Table',
    run: (size) => {
      const m = size?.match(/^(\d+)x(\d+)$/);
      if (m) insertTable(Math.min(+m[1], 50), Math.min(+m[2], 20));
    },
  },
  tableHeader: { name: 'tableHeader', label: 'Header', title: 'Toggle header row', run: () => toggleHeaderRow() },
  tableRowAdd: { name: 'tableRowAdd', label: '+ Row', title: 'Insert row below', run: () => addRow() },
  tableColAdd: { name: 'tableColAdd', label: '+ Col', title: 'Insert column right', run: () => addColumn() },
  tableRowCopy: { name: 'tableRowCopy', icon: 'rowCopy', label: 'Copy row', title: 'Copy row', run: () => copyRows() },
  tableRowPaste: { name: 'tableRowPaste', icon: 'rowPaste', label: 'Paste row', title: 'Paste row below', run: () => pasteRows(), isEnabled: () => hasCopied('row') },
  tableColCopy: { name: 'tableColCopy', icon: 'colCopy', label: 'Copy col', title: 'Copy column', run: () => copyColumns() },
  tableColPaste: { name: 'tableColPaste', icon: 'colPaste', label: 'Paste col', title: 'Paste column right', run: () => pasteColumns(), isEnabled: () => hasCopied('column') },
  tableRowUp: { name: 'tableRowUp', icon: 'moveUp', label: '↑', title: 'Move row up', run: () => moveCurrent('row', -1), isEnabled: () => canMoveCurrent('row', -1) },
  tableRowDown: { name: 'tableRowDown', icon: 'moveDown', label: '↓', title: 'Move row down', run: () => moveCurrent('row', 1), isEnabled: () => canMoveCurrent('row', 1) },
  tableColLeft: { name: 'tableColLeft', icon: 'moveLeft', label: '←', title: 'Move column left', run: () => moveCurrent('column', -1), isEnabled: () => canMoveCurrent('column', -1) },
  tableColRight: { name: 'tableColRight', icon: 'moveRight', label: '→', title: 'Move column right', run: () => moveCurrent('column', 1), isEnabled: () => canMoveCurrent('column', 1) },
  tableMerge: { name: 'tableMerge', label: 'Merge', title: 'Merge cells', run: () => mergeCells(), isEnabled: canMerge },
  tableSplit: { name: 'tableSplit', label: 'Split', title: 'Split cell', run: () => splitCell(), isEnabled: canSplit },
  tableRowDel: { name: 'tableRowDel', label: '− Row', title: 'Delete row', run: () => deleteRow() },
  tableColDel: { name: 'tableColDel', label: '− Col', title: 'Delete column', run: () => deleteColumn() },
  tableDel: { name: 'tableDel', label: 'Delete table', title: 'Delete table', run: () => deleteTable() },
  /** The width of the table: run('600px'), run('80%'), run('') for the full width. The button opens a box with it and the width of the column. */
  tableWidth: { name: 'tableWidth', icon: 'fullWidth', label: 'Width', title: 'Table width', run: (width) => setTableWidth(width ?? '') },
  /** Where a table narrower than the text sits: run('left'), run('center'), run('right'). In the box of the `tableWidth` button. */
  tableAlign: { name: 'tableAlign', label: 'Alignment', title: 'Table alignment', run: (align) => setTableAlign(align ?? '') },
  /** The width of the column with the caret, in percent of the table: run('30'); run('') makes all columns the same width. */
  colWidth: { name: 'colWidth', label: 'Column width', title: 'Column width', run: (percent) => setColumnWidth(percent ?? '') },
  /** Cell properties: they work on the cells that are selected (or the one under the caret). The pickers are built by the editor. */
  cellBackground: { name: 'cellBackground', icon: 'cellFill', label: 'Fill', title: 'Cell background', run: (color) => setCellProperty('background-color', color ?? '') },
  cellBorderColor: { name: 'cellBorderColor', icon: 'cellBorder', label: 'Border', title: 'Border color', run: (color) => setCellBorder('color', color ?? '') },
  cellBorder: { name: 'cellBorder', icon: 'cellBorder', label: 'Border', title: 'Cell border', run: (width) => setCellBorder('width', width ?? '') },
  cellAlignLeft: { name: 'cellAlignLeft', icon: 'alignLeft', label: '⇤', title: 'Align cell text left', run: () => toggleCellProperty('text-align', 'left'), isActive: () => cellProperty('text-align') === 'left' },
  cellAlignCenter: { name: 'cellAlignCenter', icon: 'alignCenter', label: '↔', title: 'Center cell text', run: () => toggleCellProperty('text-align', 'center'), isActive: () => cellProperty('text-align') === 'center' },
  cellAlignRight: { name: 'cellAlignRight', icon: 'alignRight', label: '⇥', title: 'Align cell text right', run: () => toggleCellProperty('text-align', 'right'), isActive: () => cellProperty('text-align') === 'right' },
  cellAlignTop: { name: 'cellAlignTop', icon: 'cellAlignTop', label: '⤒', title: 'Align cell text to the top', run: () => toggleCellProperty('vertical-align', 'top'), isActive: () => cellProperty('vertical-align') === 'top' },
  cellAlignMiddle: { name: 'cellAlignMiddle', icon: 'cellAlignMiddle', label: '↕', title: 'Center cell text vertically', run: () => toggleCellProperty('vertical-align', 'middle'), isActive: () => cellProperty('vertical-align') === 'middle' },
  cellAlignBottom: { name: 'cellAlignBottom', icon: 'cellAlignBottom', label: '⤓', title: 'Align cell text to the bottom', run: () => toggleCellProperty('vertical-align', 'bottom'), isActive: () => cellProperty('vertical-align') === 'bottom' },
  tableCaption: { name: 'tableCaption', icon: 'caption', label: 'Caption', title: 'Table caption', run: () => toggleCaption(), isActive: hasCaption },
  /** The language of the code block that has the caret; a box in the toolbar, built by the editor. run('python'), run('auto'). */
  codeLanguage: { name: 'codeLanguage', label: 'Language', title: 'Code language', run: (id) => setCodeLanguage(id ?? 'auto') },
  /** Saves the content as a file: PDF (through the print dialog), Word, HTML, Markdown or text. A list built by the editor; exec('export', 'docx') does one directly. */
  /** Opens a file (Word, HTML, Markdown, text, and what plugins read) in the editor; handled by the editor. */
  import: { name: 'import', icon: 'import', label: '⤒', title: 'Open file', run: () => {} },
  export: { name: 'export', icon: 'download', label: '⤓', title: 'Export', run: () => {} },
  /** Opens the bar to find and replace; built by the editor. exec('find', 'replace') opens it with the row to replace with. */
  find: { name: 'find', icon: 'find', label: '🔍', title: 'Find and replace', run: () => {} },
  /** The weight of the selected text, from light to bold; a box in the toolbar, built by the editor. */
  weight: { name: 'weight', label: 'Weight', title: 'Font weight', domEdit: true, run: (value) => value && setWeight(Number(value)) },
  /** A list to take away one kind of formatting from the selected text: bold, italic, underline, strikethrough, colour or highlight. Built by the editor. */
  clearStyle: {
    name: 'clearStyle',
    icon: 'clearStyle',
    label: 'Tx…',
    title: 'Clear one kind of formatting',
    domEdit: true,
    run: (kind) => {
      if (kind === 'color') COMMANDS.color.run('inherit');
      else if (kind === 'highlight') COMMANDS.highlight.run('transparent');
      else if (kind === 'bold' || kind === 'italic' || kind === 'underline' || kind === 'strike') clearInline(kind as InlineKind);
      else exec('removeFormat');
    },
  },
  clear: { name: 'clear', icon: 'clear', label: 'Tx', title: 'Clear formatting', run: () => exec('removeFormat') },
  undo: { name: 'undo', icon: 'undo', label: '↶', title: 'Undo', run: () => exec('undo') },
  redo: { name: 'redo', icon: 'redo', label: '↷', title: 'Redo', run: () => exec('redo') },
};

/**
 * The default toolbar: blocks of two rows. `|` starts a block and `/` a second row in it.
 * The font (typeface, size, clear formatting on top; character styles, highlight and colour below), the paragraph (lists; alignment),
 * the styles (headings and quote; inline code and code block, the two kinds of code side by side), what can be inserted (link, picture, video; table, line) and the layout (columns).
 * Undo and redo are not in it: they sit in a small strip of their own above it
 * (see DEFAULT_QUICKBAR). Items that are not in it have a place in the same blocks: `sub` `sup` after `strike`, `alignJustify`
 * `ltr` `rtl` after `alignRight`, `h3` after `h2`, and `page` `orientation` after `columns`.
 */
export const DEFAULT_TOOLBAR = [
  'font', 'size', 'weight', 'clear', 'clearStyle', '/', 'bold', 'italic', 'underline', 'underlineStyle', 'strike', 'strikeStyle', 'highlight', 'color', '|',
  'ul', 'ulStyle', 'ol', 'olStyle', 'task', '/', 'alignLeft', 'alignCenter', 'alignRight', '|',
  'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'quote', '/', 'code', 'codeblock', '|',
  'link', 'image', 'video', '/', 'table', 'hr', 'emoji', '|',
  'columns',
];

/** The strip above the toolbar. It is on when the default toolbar is used; set `quickbar` to change it. */
export const DEFAULT_QUICKBAR = ['undo', 'redo', 'find'];
