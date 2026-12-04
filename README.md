# Aurebesh

A lightweight, dependency-free WYSIWYG editor for the web. Rich text, tables, code blocks with syntax highlighting, images and video, with pluggable uploads and built-in HTML sanitizing.

A vanilla TypeScript core plus an `<aurebesh-editor>` web component, with thin wrappers for React, Vue and Angular, so it works in those or in plain HTML.

```bash
npm install aurebesh
```

**Features:** bold/italic/underline/strike, inline code, super/subscript, headings, quotes, lists, text alignment, font and text size, text and highlight colour, links (with a small editor), images (upload, paste, drag and drop, width/alignment/alt tools), YouTube/Vimeo/mp4 video, tables (size picker, header row, row/column tools, merge and split cells, drag column borders, Tab navigation, undo), code blocks with syntax highlighting, horizontal line, undo/redo, translatable UI, form integration.

## Vanilla

```ts
import { Aurebesh } from 'aurebesh';

const editor = new Aurebesh(document.querySelector('#editor')!, {
  value: '<p>Hello</p>',
  placeholder: 'Type something...',
});
editor.on('change', (html) => console.log(html));
editor.getHTML();   // clean, sanitized HTML ('' when the editor is empty): this is what to store
editor.getText();   // plain text
editor.destroy();
```

`getHTML()` (and the `change` event and the `value` of the web component) return sanitized, tidied HTML: only what the allow-list
permits, no leftovers from the browser's editing commands (empty styles, wrapper spans, placeholder `<br>`), nested lists in a
consistent shape, and an empty string for an empty editor.

## React

```tsx
import { AurebeshEditor } from 'aurebesh/react';

const options = { media: { adapter: myUploadAdapter } }; // keep it stable: define it outside the component

function Post() {
  const [html, setHtml] = useState('<p>Hello</p>');
  return <AurebeshEditor value={html} onChange={setHtml} options={options} name="body" />;
}
```

Props: `value` / `defaultValue`, `onChange`, `onError`, `options`, `placeholder`, `readOnly`, `required`, `name`, `toolbar`, `id`, `className`, `style`.
A `ref` gives you the `<aurebesh-editor>` element (`ref.current.instance` is the editor).
An options object with the same content is ignored; a new inline function (such as an upload adapter written inside the component) rebuilds the editor, so hoist it or `useMemo` it.

## Vue 3

```vue
<script setup>
import { ref } from 'vue';
import { AurebeshEditor } from 'aurebesh/vue';
const html = ref('<p>Hello</p>');
const options = { media: { adapter: myUploadAdapter } };
</script>

<template>
  <AurebeshEditor v-model="html" :options="options" name="body" />
</template>
```

Props: `v-model`, `options`, `placeholder`, `readOnly`, `required`, `name`, `toolbar`. Events: `update:modelValue`, `change`, `error`.

## Angular

A standalone component with forms support, like the React and Vue wrappers. Angular 17.2 or newer; `@angular/core`, `@angular/common` and `@angular/forms` are peer dependencies. For signal forms (Angular 21+) see [Signal forms](#signal-forms) below.

```ts
import { Component } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { AurebeshEditor } from 'aurebesh/angular';

@Component({
  selector: 'app-note',
  imports: [AurebeshEditor, ReactiveFormsModule],
  template: `<aurebesh-angular [formControl]="body" placeholder="Start typing..." />`,
})
export class NoteComponent {
  body = new FormControl('<p>Hello</p>');
}
```

That is all: no schema, no directive to write, no `import 'aurebesh/element'`. It works with `formControl`, `formControlName` and `ngModel` (`disable()` makes the editor read-only, and the control is marked as touched when the focus leaves it). Without forms use `[(value)]`:

```html
<aurebesh-angular [(value)]="html" [options]="options" [counter]="true" [maxLength]="5000" (count)="words = $event.words" />
```

| Input | |
|---|---|
| `value` | the HTML (with `valueChange`: `[(value)]`) |
| `options` | everything that cannot be an attribute: `media`, `fonts`, `colors`, `labels`, `plugins`... Define it once; a new object with the same content is ignored |
| `placeholder`, `maxLength`, `counter`, `readOnly`, `required`, `name`, `format` | as the attributes of the element |
| `page`, `pageOrientation`, `pageMargin` | the page format (see [Page format](#page-format)) |
| `toolbar`, `quickbar` | arrays of toolbar items; a change builds the editor again and keeps the text |

Outputs: `valueChange` (the HTML), `ready` (the editor), `count` (words and characters), `pageChange`, `layoutChange` and `error`. The component has `editor` (the `Aurebesh` instance, once it exists) and `editorElement` for what the inputs do not cover, for example `@ViewChild(AurebeshEditor) editor`.

### Signal forms

`<aurebesh-field>` (`AurebeshField`) is the same editor as a `FormValueControl<string>`, for the `FormField` directive of `@angular/forms/signals`:

```ts
import { Component, signal } from '@angular/core';
import { FormField, form, required } from '@angular/forms/signals';
import { AurebeshField } from 'aurebesh/angular';

@Component({
  selector: 'app-note',
  imports: [AurebeshField, FormField],
  template: `<aurebesh-field [formField]="noteForm.body" placeholder="Start typing..." />`,
})
export class NoteComponent {
  note = signal({ body: '<p>Hello</p>' });
  noteForm = form(this.note, (note) => required(note.body));
}
```

The form gives the value and the state: `disabled()` and `readonly()` make the editor read-only, and `required()`, `maxLength()` and the name of the field become the attributes of the element. The field is marked as touched when the focus leaves the editor, and `focusBoundControl()` puts the focus in the text. With `[formField]` Angular does not allow binding those inputs (`value`, `disabled`, `readonly`, `required`, `name`, `maxLength`) yourself; the other inputs and the outputs are the same as those of `aurebesh-angular`. Without a form, `[(value)]` works too.

`aurebesh-angular` also works with `[formField]` (Angular falls back to its `ControlValueAccessor`), but without `focusBoundControl()`; `aurebesh-field` is the native signal-forms control.

The editor is built in the browser only. With server-side rendering the component renders an empty element, so nothing runs on the server, and the editor appears when the page is hydrated. The package contains the Angular code in the format that the Angular CLI links when your application is built (partial compilation), so it works with AOT.

## Web component (any framework)

```ts
import 'aurebesh/element'; // registers <aurebesh-editor>
```

```html
<aurebesh-editor name="body" placeholder="Type..." required><p>Initial</p></aurebesh-editor>
```

- Emits `change` (`event.detail` is the HTML) and `error` events; has a `value` property.
- Anything that can't be an attribute (functions, lists) goes in the `options` property:
  `el.options = { media: { adapter: endpointAdapter({ url: '/api/upload' }) } };`
- Works inside a `<form>`: with a `name` its HTML is submitted, `required` is validated, `form.reset()` restores the initial content.

## Options

| Option | Description |
| --- | --- |
| `value` | Initial HTML (sanitized) |
| `placeholder` | Placeholder text |
| `readOnly` | Disable editing |
| `toolbar` | Items, e.g. `['bold','italic','|','link']`; `[]` hides it |
| `collapse` | Which groups of the toolbar fold into a dropdown first when it does not fit on one row, e.g. `['Insert', 'table']`; default: from the last group to the first; `false` lets the toolbar wrap (see *A toolbar that does not fit*) |
| `visibleItems` | Show only these items of the toolbar and the strip above it, e.g. `['bold','italic','link']` (default: all; see *Showing only some items*) |
| `headless` | No look of its own: the page styles everything (see *Your own look*) |
| `exportName` | The name of exported files, without the extension, and the title in them (default `document`) |
| `emoji` | The emoji picker and the `:short` codes (see *Emoji*): on with the `emoji` item in the toolbar; `false` turns the short codes off |
| `mentions` | `@mentions`: the people to pick from, `{ search(query) }` (see *Mentions*; default off) |
| `comments` | Comments on selected text: `{ author, threads }` (see *Comments*; default off) |
| `suggestions` | Suggestion mode (tracked changes): `{ author, enabled? }` (see *Suggestions*; default off) |
| `resizable` | The bar under the text that the user drags to change the height: `true` (default), `false`, or `{ height, min, max }` (see *The height of the editor*) |
| `blockHandles` | The grip beside a block to move it and its menu (default on; `false` leaves it out) |
| `fonts` | Font list for the font picker (default: 15 system font stacks, nothing to download) |
| `colors` | Swatches for text/highlight colour (default: 40) |
| `maxLength` | Maximum number of characters, see "Counter and limit" |
| `counter` | Show "12 words · 80 / 500 characters" under the text |
| `markdownShortcuts` | Typing `# `, `- `, … at the start of a line formats it (default `true`) |
| `labels` | Override the editor's own texts, see below |
| `media` | Image and video settings, see below |

The toolbar is made of **blocks**. In the `toolbar` option `|` starts a new block and `/` starts a second row inside a block. A block always stays in one piece: when the toolbar is narrow, whole blocks go to the next line instead of a block being cut in two. The default:

```
font size weight clear clearStyle / bold italic underline underlineStyle strike strikeStyle highlight color | ul ulStyle ol olStyle task / alignLeft alignCenter alignRight | h1 h2 h3 h4 h5 h6 quote / code codeblock | link image video / table hr | columns
```

That is five blocks: the font (typeface, size and clear formatting on top, character styles, highlight and colour below), the paragraph (lists, then alignment), the styles (headings and quote on top, then the two kinds of code, inline and block), what you can insert (link, picture and video, then table and line) and the layout (columns). Leave out every `/` and each block is a single row that wraps like before (a block with a name, `#Name`, that has more than three buttons goes to the next line after every three); a toolbar without any `|` is one block.

**Icons.** Buttons whose symbol was not obvious (undo and redo, clear formatting, lists, alignment, quote, the two kinds of code, link, picture, video, table, line, text direction) show a line drawing; the letters of bold, italic, underline and strikethrough and the headings stay as they are. The two colour buttons are a letter A (text colour) and a marker pen (highlight), each with a bar underneath that shows the colour chosen last (black and yellow to begin with, and again after "Automatic" or "No highlight") and a small arrow for the palette that opens. The drawings are inline SVG in the colour of the text, so they follow your theme and the pressed state, and the editor needs no icon font or image files. A button keeps its name for screen readers and as its tooltip (the `labels` option translates it).

**Undo and redo** are in a small strip of their own above the toolbar: the `quickbar` option (default `['undo', 'redo']`) lists what is in it, and `quickbar: []` removes it. With a `toolbar` of your own the strip is empty, so they are not there twice; put `undo` and `redo` in `toolbar` or give `quickbar` yourself. On the element: `toolbar="font,size,/,bold,italic,|,link"` and `quickbar="undo,redo"`. The strip is for what is about the document and not the text: besides undo and redo it can hold any item (`find`, `import`, `export`, `comment`, `suggest`, `sidebar`, `fullscreen`...), which also keeps the toolbar for the formatting, with room for its blocks. In it `|` is a thin line between groups of buttons and `>` a space that pushes what follows to the end of the strip: `quickbar: ['undo', 'redo', '|', 'find', '|', 'import', 'export', '>', 'sidebar', 'fullscreen']`.

Items that are not in the default have a place in the same blocks, so a toolbar with everything reads like this:

```
font size clear clearStyle / bold italic underline underlineStyle strike strikeStyle sub sup highlight color | ul ol task / alignLeft alignCenter alignRight alignJustify ltr rtl | h1 h2 h3 quote / code codeblock | link image video / table hr | columns page orientation
```

**A ribbon.** Give a block a name with `#Name` and the toolbar gets the larger look of a ribbon: the name above the buttons, bigger buttons, a tinted pressed state. `>` sends the blocks after it to the far end of the toolbar. `indent` and `outdent` move a paragraph, heading or quote in steps of 24px (a list item goes one level deeper or back), and `fullscreen` makes the editor fill the window (Escape returns). Hovering a button shows a tooltip with its name and shortcut.

```
#History undo redo | #Text bold italic underline | #Structure h1 h2 quote | #Align alignLeft alignCenter alignRight indent outdent | #Lists ul ol | #Insert link image video table hr | #Code code codeblock > #View fullscreen
```

The colours of this look are variables too: `--aurebesh-icon`, `--aurebesh-label` (the names), `--aurebesh-hover`, `--aurebesh-active-bg`, `--aurebesh-active-color`, `--aurebesh-tip-bg` and `--aurebesh-tip-color`.

**Layout panel.** The `layout` item is a button that opens a panel beside the text (and closes it again): the page width (the same choice as the `page` item), the maximum width of the text, the space around it and the line spacing. The last three are only about how the text is shown: they are variables on the editor (`--aurebesh-text-width`, `--aurebesh-pad-x`, `--aurebesh-pad-y`, `--aurebesh-line`) and are not part of the HTML. Set them from code with `layout: { textWidth: 800, padding: 48, lineHeight: 1.7 }` (option) or `editor.setLayout({ padding: 24 })`, read them with `getLayout()`, and listen to the `layout` event (the element fires a `layout` event with the settings as `detail`). `null` is the default of the editor. On a page format the width and the space belong to the sheet, so those two fields are off.

Theme via CSS variables: `--aurebesh-border`, `--aurebesh-bg`, `--aurebesh-color`, `--aurebesh-accent`, `--aurebesh-toolbar-bg`, `--aurebesh-code-bg`, `--aurebesh-min-height`, `--aurebesh-max-height` (a fixed maximum height of the text area: the text then scrolls inside the editor while the toolbar stays in view; without it the editor grows with the text and the toolbar scrolls along with the page), and `--aurebesh-hl-keyword|string|comment|number|function|type|tag` for code colours.

### Showing only some items

`visibleItems` lists the items that are shown; everything else is left out. Without it every item is shown, as always. Unlike `toolbar`, it does not change the layout: the items keep their own block, row and order in the toolbar (and in the strip above it), and a block that has nothing left goes away. It works on what would be shown anyway, so it also applies to a `toolbar`, `quickbar` or plugin items of your own; to add an item that is not in the default (say `h3`), put it in `toolbar`.

```json
{
  "visibleItems": ["bold", "italic", "h1", "h2", "link", "image", "undo", "redo"]
}
```

It is a plain option, so a configuration kept as JSON can be passed as it is: `new Aurebesh(el, JSON.parse(config))`. It works the same way in React (`options={{ visibleItems }}`), Vue (`:options`) and Angular (`[options]`). On the element it is a list with commas: `<aurebesh-editor visible-items="bold,italic,link">`.

- A name that is not an item (a typing error, or `heading` instead of `h1`) is ignored, so the editor always works. `[]` shows no toolbar at all.
- Hiding an item hides what belongs to it, as leaving it out of `toolbar` does: without `table` there are no table tools, without `image` no tools on a picture, without `link` no bar on a link, and without `callout` no slash menu.
- Keyboard shortcuts keep working (`Mod+B` still makes text bold), and so do Markdown shortcuts; turn those off with `markdownShortcuts: false`.
- Other parts of the editor have options of their own: `blockHandles`, `find`, `slash`, `counter`, `resizable`, `modes`.

The items:

| Group | Items |
| --- | --- |
| History and document | `undo` `redo` `find` `import` `export` `fullscreen` |
| Font | `font` `size` `weight` `clear` `clearStyle` |
| Character styles | `bold` `italic` `underline` `underlineStyle` `strike` `strikeStyle` `sub` `sup` `code` `highlight` `color` |
| Paragraph | `ul` `ulStyle` `ol` `olStyle` `task` `indent` `outdent` `alignLeft` `alignCenter` `alignRight` `alignJustify` `ltr` `rtl` |
| Styles | `h1` to `h6` (and `heading`) `quote` `codeblock` `codeLanguage` `callout` |
| Insert | `link` `image` `video` `table` `hr` |
| Layout | `columns` `page` `orientation` `layout` `blocks` `sidebar` |
| Comments and suggestions (with those options) | `comment` `comments` `suggest` `suggestions` |

The items that plugins add (with `toolbarExtend`) can be listed by their names too. `COMMANDS` (exported) has every command, including the table and picture tools that appear on their own.

## The handle of a block: move, copy, delete, turn into

When the pointer is over a block, a grip (six dots) shows in the margin beside it. A block is a paragraph, a heading, a list (as a whole), a quote, a code block, a table, a callout, a picture, or a row of columns; the blocks in a column have handles of their own, and so does the row.

- **Drag** the grip to move the block: a line shows where it will go (in the text, or in a column), and a drop onto the block itself does nothing. A column that is left empty gets a paragraph to type in.
- **Click** the grip for a menu: *Duplicate*, *Move up*, *Move down*, *Delete*, and *Turn into* (paragraph, heading 1 to 3, bullet list, numbered list, task list, quote, code block, callout). The text and the formatting in it stay: a list becomes a paragraph for each item, a list into another kind of list keeps its nesting, and a table or a row can be moved and deleted but not turned into something else. The menu is a `role="menu"` that works with the arrow keys, Home, End, Enter and Escape.
- **Keyboard**: `Alt+Shift+Up` and `Alt+Shift+Down` move the block with the caret, and `Alt+Shift+M` opens its menu.

The grip is not shown in the HTML and Markdown views or in a read-only editor. On a screen that has no hover (a phone, a tablet) it stays with the block that has the caret instead, and a tap on it opens the menu (there is nothing to drag with there, and *Move up* and *Move down* do the same). Everything it does is also in the keyboard and the menu. `blockHandles: false` leaves it out. The grip stands in a margin of its own beside the text (28 px, `--aurebesh-handle-gutter`; in a page format it is beside the sheet), so that it does not cover the first letters, a task box or a table's grips; a headless editor has no margin of its own, so there the page makes room for it. A table with the caret in it has grips of its own on its edge, so its handle is left out then (the menu is still there with `Alt+Shift+M`).

A browser has no undo for blocks that are moved, and puts blocks that are inserted as HTML together with the ones beside them, so the editor does these changes itself and keeps them in a history of its own. `Ctrl+Z` and `Ctrl+Y` (and the buttons, and the menu of the browser) take them back and do them again, **in the order of what was done**: typing after a move is undone first, then the move. Replace all (see below) is in that history too. What was done before a move by the browser's own undo stack stays undoable as long as the text is as it was, but undo after a move and several changes of the text in other blocks can take the browser's own history with it: a change made by the handle is the one to undo right after you made it.

## A toolbar that does not fit

When the toolbar is too wide for one row, its groups do not drop to a second row: they **fold away one by one**, each into a single button (its icon and an arrow) that opens what was in the group in a dropdown. A group stays where it was, so the toolbar keeps its order. The groups come back when there is room again, and the editor follows its own width, not the window's.

- Which group folds first: by default **the last one**, then the one before it, so what is at the front stays in view the longest.
- `collapse` changes that: a list of the names of groups (`#Insert` in the toolbar is `'Insert'`) or of any item in a group (`'table'`), first the ones that may go first. Groups that are not in the list follow, last to first.
- `collapse: false` leaves the toolbar as it was: it wraps onto more rows.
- Below 640 px the toolbar is one row that scrolls sideways, and nothing folds (see *Phones and tablets*).

```js
new Aurebesh(element, {
  toolbar: ['#Text', 'bold', 'italic', '|', '#Lists', 'ul', 'ol', '|', '#Insert', 'link', 'image', 'table'],
  collapse: ['Insert', 'ul'], // Insert goes first, then the group with the bullet list
});
```

## Phones and tablets

The editor works with a finger. Below a window width of 640 px:

- the toolbar is **one row that scrolls sideways** (a ribbon with its names above the groups would take most of the screen), and its dropdowns (colours, lists, the size of a table) are fixed under their button, so that the scrolling toolbar does not cut them off. They close when the toolbar is scrolled;
- the find bar goes over more lines instead of out of the window.

On a screen with a touch pointer (`pointer: coarse`) the buttons, the menus and the handles of a table are at least 40 px, and the tip with the name of a button is not shown at every tap. The page needs `<meta name="viewport" content="width=device-width, initial-scale=1">`, as any page for a phone does; without it the phone shows a page of 980 px, scaled down.

## The size of pictures and videos

Click a picture, a video or an embedded video (YouTube, Vimeo) and a frame with a square on each corner and in the middle of each side appears. Drag one to change the size, with a mouse, a finger or a pen:

- a **corner** scales the picture and keeps its shape; hold **Shift** to change both sides freely;
- a **side** changes that side, and the other follows to keep the shape; with **Shift** only that side changes.

In the tools row above the text the **width** and the **height** are fields in pixels, with a lock that keeps the shape (on by default). Give two pictures the same height and they are as high as each other, also next to each other: a picture and a video stand in the line, so two of them share a line when they fit. The buttons 25, 50, 75 and 100% and the alignment are still there. **Delete** removes a picked video.

The size is **in the HTML itself**, in the style of the element, so it looks the same wherever the HTML is shown:

```html
<img src="…" style="width: 300px; height: auto; aspect-ratio: 300 / 150; max-width: 100%">
```

The width is in pixels (or percent), the shape is an aspect ratio so that the height follows when the box is narrower, and it is never wider than the box it is in. An embedded video that has no size gets the usual 16:9 (560 px wide, at most as wide as its box), instead of the 300 by 150 pixels that a browser makes of an iframe where the page has no CSS for it. The sizes pass the sanitizer; anything else in a `style` is still dropped.

## The height of the editor

Under the text there is a bar with a grip: drag it (with a mouse, a finger or a pen) to make the editor higher or lower. It is on by default; `resizable: false` leaves it out. Until it is used the editor is as high as the text (at least its minimum height, and not higher than `--aurebesh-max-height` when the page gives one); after that it has a height of its own, the text scrolls inside it and the toolbar stays in view. The height is the one of the text with the sidebar beside it, not of the toolbar.

```js
new Aurebesh(element, {
  resizable: { height: 400, min: 200, max: 800 }, // all three are optional
});
```

- `height` is the height to start with, in pixels (default: as high as the text), `min` the lowest (default: `--aurebesh-min-height`, 150) and `max` the highest (default: **the height of the window**, so that the bar cannot be dragged out of sight; a window that gets lower takes the editor along).
- **Keyboard**: the bar is a separator that can be focused. `Arrow Up` and `Arrow Down` change the height by 24 px, `Page Up` and `Page Down` by 200 px, `Home` and `End` go to the lowest and the highest, and `Enter` (or a double click on the bar) goes back to the start: the `height` of the options, or as high as the text.
- **From code**: `setHeight(px)` (or `null` for as high as the text) and `getHeight()` (the height, or `null` when the editor has none of its own). The `resized` event (`onResized` in React, `@resized` in Vue, `(resized)` in Angular, a DOM event on `<aurebesh-editor>`) gives the height when the user is done dragging, or a key changed it; the editor does not keep it, so save it where you want it and give it back as `height`.
- A height of the user replaces `--aurebesh-max-height` while it is there. In full screen the bar is not shown and the editor fills the window; the height is back when it ends. On a page format the sheet scrolls inside the height. Headless editors have the bar too (its class is `aurebesh-resize`, the grip `aurebesh-resize-grip`) and style it themselves.

## Find and replace

`Mod+F` opens a bar under the toolbar (`Mod+H` opens it with the row to replace with), and so does the magnifying glass in the strip above the toolbar (the `find` item). The selected text is the text to find.

- **Find**: every match is marked in the text, with the current one in another colour, and the bar says *3 of 12*. `Enter` goes to the next match and `Shift+Enter` to the one before (round the end). The text is searched as you type, and again when the text changes.
- **Options**: *Match case* (`Aa`) and *Whole word* (`ab`). What is typed is text, never a pattern, so `a.b` and `(x)` find just that.
- **Replace** replaces the current match and goes to the next; `Enter` in the field to replace with does it too. **Replace all** replaces every match, over paragraphs, list items, table cells, code and formatting. A match goes over formatting ("hello world" when *hello* is bold), but not over blocks or line breaks. A replacement has the formatting of where the match started, and what is typed is never read as HTML.
- `Escape` closes the bar and leaves the current match selected in the text.

Replace goes in the undo history of the browser, so `Ctrl+Z` takes one back. **Replace all** changes many places at once, so the editor keeps it in its own history (see *The handle of a block*): `Ctrl+Z` takes all of it back, and the bar also shows an **Undo** button next to it that puts the text back for as long as the text has not been changed in the meantime. The markings need the CSS Custom Highlight API (see Browser support); without it the bar still finds, counts and replaces, and the current match is the selection when you close the bar.

```js
new Aurebesh(el, { find: false });   // leave Mod+F and Mod+H to the browser
editor.openFind({ query: 'cat', replace: true });   // from code
editor.closeFind();
```

The bar is not there in the HTML and Markdown views, and in a read-only editor the row to replace with is not (find works). The colours are `::highlight(aurebesh-find)` and `::highlight(aurebesh-find-current)`, and the bar is `.aurebesh-find` (see headless below).

## Your own look: headless

By default the editor brings a look: colours, borders, spacing, icons. For a page with its own design, **headless** takes that away and keeps only what the editor needs to work.

```js
new Aurebesh(el, { headless: true });
```

```html
<aurebesh-editor headless toolbar="bold,italic,|,link"></aurebesh-editor>
```

What is left is `HEADLESS_CSS`, about fifty short rules and nothing of a look: what is hidden (`[hidden]`), what floats above the text (the dropdowns, the tooltip, the slash menu, the handles to move rows and columns of a table, the line that shows where a block goes), what is a row or a grid (the toolbar and its blocks, the sidebar, the colour grid), a size for the icons, the placeholder, and the CSS variables for the height and the page format. There are no colours, borders, radii, fonts or shadows in it. The markup, the class names and the attributes are the same as in the editor with its look, so the page styles the same things (the root has the extra class `aurebesh-headless`).

Two limits: **it goes for the whole page** (the styles are global by class name, so when one editor on a page has the built-in look, the others on it have it too), and **the colours of code, callouts and task boxes are yours to set**.

**What there is to style**

| Class or attribute | What it is |
| --- | --- |
| `.aurebesh` | the editor (the root) |
| `.aurebesh-toolbar`, `.aurebesh-quickbar` | a toolbar; `.aurebesh-group` is a block of it (with `.aurebesh-group-label` for its name), `.aurebesh-row` a row of buttons |
| `.aurebesh-cmd-<name>` | the button of a command (`.aurebesh-cmd-bold`); `aria-pressed="true"` when it is on, `disabled` when it cannot be used |
| `.aurebesh-icon` | the icon (an `svg`) in a button; `currentColor` is the colour of the text |
| `.aurebesh-font`, `-size`, `-weight`, `-columns`, `-codelang` | the boxes of the toolbar |
| `.aurebesh-table-picker`, `.aurebesh-table-pop` | a button with a dropdown, and the dropdown (`hidden` while it is closed) |
| `.aurebesh-color-grid`, `.aurebesh-table-grid` | the swatches, and the squares of the table size |
| `.aurebesh-body`, `.aurebesh-stage`, `.aurebesh-content` | the area under the toolbar, what holds the text, and the text itself (`.is-empty` while there is none) |
| `.aurebesh-panel`, `.aurebesh-panel-tab`, `.aurebesh-block` | the sidebar, its tabs and the building blocks in it |
| `.aurebesh-footer`, `.aurebesh-count`, `.aurebesh-modes`, `.aurebesh-mode` | the footer, the counter and the switch between the views (`aria-checked`) |
| `.aurebesh-status` | a message (`.error` for an error), a live region |
| `.aurebesh-tip`, `.aurebesh-slash`, `.aurebesh-slash-item` | the tooltip, and the slash menu with its options (`aria-selected`) |
| `.aurebesh-link-tools`, `.aurebesh-image-tools`, `.aurebesh-table-tools`, `.aurebesh-code-tools` | the rows that show for a link, an image, a table or a code block |
| `.aurebesh-blockhandle`, `.aurebesh-blockmenu`, `.aurebesh-blockmenu-item`, `.aurebesh-moving` | the grip beside a block, its menu and its items, and the block that is being dragged |
| `.aurebesh-export-pop`, `.aurebesh-export-item` | the list of the export button and its items (`data-format`) |
| `.aurebesh-find`, `.aurebesh-find-input`, `.aurebesh-find-count` | the bar to find and replace, its fields and the count (`::highlight(aurebesh-find)` and `-find-current` mark the matches) |
| `[data-callout]`, `ul[data-task]`, `pre[data-language]`, `[data-layout]` | callouts, task lists, code blocks and the rows and columns of a layout, in the text |

For the code colours there are `::highlight(aurebesh-comment)`, `-string`, `-number`, `-keyword`, `-function`, `-type` and `-tag`. To start from the colours of the editor, `DEFAULT_CSS` is the whole stylesheet as a string, and `calloutCss()` and `taskListCss()` are the parts for callouts and task boxes.

**Your own toolbar.** `toolbar` already decides which buttons there are and in which order (see *Toolbar*), also `toolbar: []` for none. To draw the buttons yourself, use the commands of the editor: `exec(name, arg?, extra?)` does one, `isActive(name)` and `isEnabled(name)` say what a button should show, and the `state` event says when to look again (the selection moved, or the text changed). `listCommands()` lists the names.

```js
const editor = new Aurebesh(el, { headless: true, toolbar: [] });
for (const button of document.querySelectorAll('[data-command]')) {
  button.addEventListener('mousedown', (e) => e.preventDefault()); // keeps the selection in the text
  button.addEventListener('click', () => editor.exec(button.dataset.command));
}
editor.on('state', () => {
  for (const button of document.querySelectorAll('[data-command]')) {
    button.setAttribute('aria-pressed', String(editor.isActive(button.dataset.command)));
    button.disabled = !editor.isEnabled(button.dataset.command);
  }
});
```

**The commands and what they take**

| `exec(...)` | |
| --- | --- |
| `'bold'`, `'italic'`, `'underline'`, `'strike'`, `'code'`, `'sup'`, `'sub'`, `'clear'` | toggle on the selection (`'clear'`: remove all formatting) |
| `'h1'`, `'h2'`, `'h3'`, `'quote'`, `'codeblock'`, `'ul'`, `'ol'`, `'task'`, `'hr'`, `'indent'`, `'outdent'` | blocks and lists |
| `'alignLeft'`, `'alignCenter'`, `'alignRight'`, `'alignJustify'`, `'ltr'`, `'rtl'` | alignment and direction |
| `'color'`, `'highlight'` + a colour (`'#dc2626'`, `'inherit'`) | text colour, highlight |
| `'size'` + points (`'14'`, `'default'`), `'weight'` + `'300'` to `'700'`, `'font'` + a font family | size, weight, typeface |
| `'link'` + an address (`''` removes it) | a link on the selection |
| `'image'`, `'video'` + an address (and an alt text) | insert media |
| `'callout'`, `'codeLanguage'` + a type or a language (`'warning'`, `'python'`) | a callout, the language of the code block |
| `'table'` + `'3x4'` and the `'table…'` commands (`'tableRowAdd'`, `'tableMerge'`...) | tables |
| `'export'` + `'docx'`, `'pdf'`, `'html'`, `'markdown'`, `'text'` | save a file (see *Export*) |
| `'undo'`, `'redo'`, `'fullscreen'`, `'find'` (`'find', 'replace'` with the row to replace with) | history, full screen, the bar to find and replace |

Everything else that the toolbar can do is in `editor.listCommands()`, and `editor.setHTML()`, `setMarkdown()`, `getHTML()` and the other methods are the same as ever.

## Sidebar and plugins

The **sidebar** is a panel beside the text with room for one or more panels, shown as tabs. The toolbar item `sidebar` is one button that shows and hides it (it opens with the panel that was open last), and has **all** the panels: `layout` (the page width, the text width, the space around the text and the line spacing), `blocks` (see below) and the panels of plugins. So `toolbar: [..., 'sidebar', 'fullscreen']` is all it takes, and the layout and the blocks are a part of the sidebar, not buttons of their own. A panel can still have a button of its own (`layout`, `blocks` or the id of a plugin panel), also next to `sidebar`: it opens that panel. `editor.openPanel(id)`, `closePanel()` and `getOpenPanel()` do the same from code, and the `panel` event tells which one is open. With one panel the header shows its title, with several it shows tabs (arrow keys move between them). Escape closes the sidebar and the focus goes back to the toolbar item.

A **plugin** adds a mode or a set of tools without the editor knowing about it. It is a plain object in the `plugins` option, made with `definePlugin` for type checking:

```ts
import { Aurebesh, definePlugin } from 'aurebesh';

const notes = definePlugin({
  name: 'notes',
  css: '.my-note{color:#b45309}',
  labels: { notes: 'Notes', 'ui.notes.empty': 'No notes yet' },
  commands: { stamp: { name: 'stamp', label: '✓', title: 'Stamp', run: () => document.execCommand('insertText', false, '✓') } },
  panels: [{ id: 'notes', title: 'Notes', label: 'N', build: () => Object.assign(document.createElement('div'), { textContent: 'No notes yet' }) }],
  setup(context) {
    return {
      toolbar: ['#Notes', 'stamp', 'notes', '|', 'bold', 'italic'], // when the user gives no toolbar
      api: { count: () => 0 }, // editor.plugin('notes').count()
    };
  },
});

new Aurebesh(el, { plugins: [notes] });
```

- **Toolbar items** go through the same blocks as every other item (`|`, `/`, `#Name`, `>`), with the same tooltips and keyboard handling. `commands` gives them a label, a title and what they do; `icons` adds line drawings (shapes on a 24 by 24 grid); `buildItem(item)` builds an item itself (return `undefined` for one that is not yours). A panel in `panels` gets a toolbar item with its `id` that opens it. `toolbarExtend: [{ after: 'bold', items: ['|', 'myTool'] }]` adds items to the toolbar *also when the user gave their own* (`after` or `before` an item; at the end when it is not there; a name that is in the toolbar already is not added twice).
- **Texts and styles:** `labels` are the English texts of the plugin, below the `labels` the user gives (a plugin can ship a translation to spread into them); `css` is added to the page once.
- **Hooks** of the instance that `setup` returns: `attach` (the editor exists: `context.content` and `context.stage` can be used), `keydown`, `paste` and `drop` (return `true` when you dealt with it, and the editor leaves it alone), `dragover` (return `true` for a drag you want: a browser only sends `drop` to a target that accepts it, and the editor accepts files only), `input`, `readOnlyChanged`, `destroy`. `output` adds formats to `getValue(name)` and to the `format` of the element, `load` is the other side (`editor.setValue(value, name)` reads that format and returns HTML), and `markdownShortcuts` sets their default.
- **Dragging fields from a panel into the text:** make the items in your panel `draggable`, set the data in `dragstart`, accept it in `dragover` and put it in the text in `drop` with `context.insert(html, { x: e.clientX, y: e.clientY })`. `insert` places the caret at that point, sanitizes what you give it (so list the attributes of your chip in `sanitize`), is one step for undo, and leaves the caret behind a non-editable chip (`contenteditable="false"`), so one Backspace removes it.
- **Events:** `context.emit(name, detail)` reaches `editor.on(name)`; names listed in `events` also become DOM events of the `<aurebesh-editor>` element.
- **The sanitizer** keeps only what a plugin allows, and only in that editor: `sanitize: { attributes: { span: ['data-x'] }, clean(el) { /* remove what is not safe */ } }`.
- **The context** has `editor`, `doc`, `root`, `content`, `stage`, `t()` (texts), `changed()` (report a change you made), `fail()`, `listen()` (a listener that is removed on destroy), `focus()`, `insert()`, `restoreSelection()`, `closeOnOutside()`, `isEditable()` and `openPanel()` / `closePanel()`.

On the element: `el.options = { plugins: [notes] }`. React and Vue pass them in `options` too.

## Building blocks: rows, columns and content

The *Blocks* tab of the sidebar (the `sidebar` item, or the `blocks` item for a button of its own) has blocks to build a layout from, in the order *rows, columns, content*:

- **Layout**: a row of 1 column, 2 columns, 3 columns, 30 / 70, 70 / 30 or 25 / 50 / 25.
- **Content**: heading, text, image, button (a link that looks like one) and divider.

**Drag** a block onto the text: a line shows where it will go (before or after the block under the pointer, or in a column), and it can go in a column, also a row in a column. **Click** a block to add it after the block that has the caret instead (or in the place of an empty line), which is how to do it with the keyboard and on a touch screen, where dragging between the panel and the text does not work. A heading or a paragraph is added with its text selected, so that typing replaces it; an image asks for a file (and goes through the upload adapter); a button is a link, so its address is changed with the link tools. Adding a block is one step for undo.

While the caret is in a row, a row of tools shows its **distribution** (the presets, or the one the HTML has), the **gap** between the columns, and **Delete row layout**. A new distribution with fewer columns moves the content of the columns that go to the last one that stays; with more, the new columns are empty. The editor keeps the layout whole: every column has something to type in, there is a paragraph beside a row at the start and the end of the text, and Backspace at the very start of a column (or Delete at the very end) does nothing instead of joining the column with what is beside it.

```js
new Aurebesh(el, { toolbar: [...DEFAULT_TOOLBAR, 'sidebar'] });
editor.addBlock('row2');          // from code: after the block that has the caret
editor.addBlock('heading');
```

A row is plain HTML, a grid of columns, and nothing of the editor is in it:

```html
<div data-layout="row" style="display: grid; grid-template-columns: 3fr 7fr; gap: 16px">
  <div data-layout="col" style="min-width: 0"><h2>Heading</h2></div>
  <div data-layout="col" style="min-width: 0"><p>Text</p>
    <p><a href="https://example.com" data-button="" style="display: inline-block; padding: 10px 20px; background-color: #2563eb; color: #ffffff; border-radius: 6px; text-decoration: none">Button</a></p></div>
</div>
```

The sanitizer allows this and no more: a `div` with `data-layout` `row` or `col`; on a row `display: grid`, `grid-template-columns` of up to six columns in `fr` or `%`, `gap` in px and `align-items`; on a column padding, a background and `min-width: 0`; on a link that has `data-button` the few styles of a button. Anything else is removed, so a grid cannot be used for more than a layout. CSS grid is not supported by e-mail clients: for HTML e-mail use a table instead (see Tables). In Markdown and text the columns are the content one after the other. The editor shows the columns with a dashed outline; the HTML you get has none of it, so give `[data-layout="row"]` and the columns the look and the responsive behaviour you want in your own CSS (for example one column on a narrow screen, with `grid-template-columns` set to `1fr` in a media query with `!important`).

Blocks in the text are moved with their handle (see *The handle of a block*). A panel with the properties of the block that is selected is not there yet.

## Code blocks and their language

The `codeblock` item makes a code block (`<pre>`; also `` ``` `` + Enter). While the caret is in a code block a row appears under the toolbar with a box to give the block a **programming language**; it shows the language of the block that has the caret. Put `codeLanguage` in `toolbar` to have the box in the toolbar itself instead (it is greyed out while the caret is not in a code block). The choices are:

- **Auto** (the default): the generic colours, which do reasonably for most languages (comments, strings, numbers, keywords, functions, types and tags). Nothing is saved.
- **Plain text**: no colours.
- **JavaScript, TypeScript, JSON, HTML, XML, CSS, Python, Java, C#, C, C++, Go, Rust, PHP, Ruby, SQL, Bash and YAML**: the language reads its own comments, strings and keywords (SQL in any case; the keys of JSON, YAML and CSS; the variables of shell and PHP; the attributes of HTML), so `#` is a comment in Python and `//` is not.

The language is a name on the block, a plain name of up to 20 letters, digits and hyphens, and the sanitizer keeps nothing else of it:

```html
<pre data-language="python">def hello(name):
    return "Hello " + name</pre>
```

In the editor the language stands in the corner of the block. You can also type it: `` ```py `` + Enter makes a Python block. In Markdown it is the word after the fence (`` ```python ``), and it is read from it, also in its short names (`js`, `ts`, `py`, `sh`, `yml`, `c#`, `c++`...); a language that is not in the list (such as `mermaid`) is kept as it is, with the generic colours. The colours need the CSS Custom Highlight API (see Browser support); the language is kept without it. Choosing a language is a change of the block itself, so the browser's undo does not take it back.

The `CODE_LANGUAGES` list and `normalizeLanguage()` are exported, for a page that wants the same names.

## One button where there were two

Items that belong together are one button with an arrow, instead of two buttons next to each other. The button does what it did; the arrow opens the dropdown of its look. Nothing changes in the `toolbar` option: when the second item follows the first, they are drawn as one.

| The button | The arrow (the item that follows it) | The dropdown has |
| --- | --- | --- |
| `underline` | `underlineStyle` | the kind of line and a colour |
| `strike` | `strikeStyle` | a single or a double line and a colour |
| `clear` | `clearStyle` | what to take away: bold, italic, a line, a colour, or everything |
| `ul` | `ulStyle` | the marker of a bullet list: a disc, a circle or a square |
| `ol` | `olStyle` | the numbering: numbers, letters (a. b. c. and A. B. C.) or Roman numerals (i. ii. and I. II.) |

**Headings** are one dropdown too: two or more of `h1` to `h6` in a row make one button (the item `heading` is all six), and its list has normal text and the levels, each shown as big as it will be. The default toolbar has all six; `Mod+Alt+1` to `6` and `# ` to `###### ` at the start of a line make them too. An item that stands alone (`h2` between other things, `underlineStyle` without `underline`) is a button of its own, as before.

**The look of a list** is in the style of the list, so it is in the HTML, whatever shows it: `<ol style="list-style-type: lower-alpha">`. The sanitizer keeps these looks (`disc`, `circle`, `square`, `decimal`, `lower-alpha`, `upper-alpha`, `lower-roman`, `upper-roman`) and nothing else. Choosing a look in a text that is no list yet makes it a list, and a list of the other kind turns into this one. Word documents have it as the kind of numbering (`lowerLetter`, `upperRoman`, a circle or a square for a bullet) when you export, and read it back when you import. Markdown has a list, without the look of its marker.

## Task lists

The `task` item (in the default toolbar, next to the lists) turns the line with the caret into a list with a box before every item; in a bullet list or a numbered list it turns that list into one, and in a task list it makes it an ordinary list again. Also from the slash menu (`/task`) and with `Mod+Shift+9`.

- **Check** an item with a click on its box (the caret stays where it was), or with `Mod+Enter` when the caret is in it. A read-only editor cannot be checked.
- **Enter** makes a new item that is not checked, also after a checked one; Enter on an empty item leaves the list.
- **Nested**: `Tab` makes the item part of a list inside the item before it, which is a task list too, and `Shift+Tab` takes it back. The checked state goes along.
- **Paste**: the checkboxes of a task list pasted from GitHub and the like become task items.

The HTML has no input in it, only two attributes:

```html
<ul data-task="">
  <li data-checked="true">Write the docs</li>
  <li>Release<ul data-task=""><li>Tag</li></ul></li>
</ul>
```

The box is drawn with CSS, which the editor has. On a page that only shows the HTML, put `taskListCss()` in a `<style>` (it is exported), and colour it with `--aurebesh-task-color`, `--aurebesh-task-border` and `--aurebesh-task-radius`. The sanitizer allows `data-task` on a `ul` and `data-checked="true"` on an item of one, and nothing else. In Markdown it is `- [ ] todo` and `- [x] done`, in and out, nested as well; in a list where only some items have a box, all of them get one. In text it is the content. Two limits: checking an item is a direct DOM edit, so the browser's undo does not cover it (typing and splitting are), and the state is not read out by a screen reader, because the box is not an element: use `Mod+Enter` and write the state in the text when it matters.

## Font size

The `size` item is a box with sizes in **points**, as in Word and Google Docs: 8, 9, 10, 11, 12, 14, 16, 18, 20, 24, 28, 32, 36, 48 and 72, and *Default*, which takes the sizes of the selected text away. The box shows the size of the text that has the caret, also when it is not in the list (a heading has its own size, and shows it: 24 for a heading 1). With only a caret the size is for the text that is typed next.

The sizes of the box are the `sizes` option (points, 8 to 200):

```js
new Aurebesh(el, { sizes: [10, 12, 14, 18, 24, 36] });
```

The size is a style on a span, in points, whatever the size of the text around it:

```html
<p>Normal text, <span style="font-size: 18pt">bigger</span> and <span style="font-size: 9pt">smaller</span>.</p>
```

The sanitizer allows `font-size` in `pt` or `px` (6 to 299) and the names of the seven steps that older content has (`small`, `x-large`...) on a span, and nothing else (no `em` or percentages). A browser makes the text of the page 16 px, which is 12 pt, so *12* is the normal size of the editor. `editor.exec('size', '14')` sets 14 pt from code; `'1'` to `'7'` still set one of the seven steps. Markdown has no sizes: the text is plain there. Setting a size is in the undo history (the span is made by the browser); typing a size at a caret needs the typing that follows it.

## Font weight

The `weight` item is a box with five weights: **light** (300), **regular** (400), **medium** (500), **semibold** (600) and **bold** (700). It gives the selected text that weight, and it shows the weight of the text that has the caret. A weight replaces the one the text had (bold included), *Regular* takes it away, and in a heading, which is bold by itself, a lighter weight makes the text lighter than the heading. Without a selection it does nothing.

Bold is `<strong>` (or `<b>`), as the bold button makes it. The weights between are a style on a span:

```html
<p><span style="font-weight: 300">Light</span> text, <span style="font-weight: 600">semibold</span> text and <strong>bold</strong> text.</p>
```

The sanitizer allows `font-weight` 300, 400, 500 and 600 on a `span` and nothing else. **Which weights show depends on the font.** A browser uses the weight the font has that is nearest to the one asked for, so a font that has only regular and bold (many system fonts) shows light and medium as regular, and semibold as bold; a variable font or a font with all the weights shows every one. The HTML always says what was chosen, so it looks right again with a font that has the weight (the `fonts` option takes the families to choose from, and a page can load a font with its weights). In Markdown only bold is kept (`**text**`); the other weights are plain text. The clear buttons take a weight away with the bold: *Clear formatting* and the *Bold* entry of the list of the clear button.

## Inline code, superscript and subscript

**Inline code** (`code` item, `Mod+E`) puts the selected text in `<code>`; the same button, with the caret in code or a selection that reaches it, takes the code away. The other formatting stays: bold and links in the text go along into the code, taking the code away leaves them where they were, and a selection over several blocks gets a piece of code in each (and stays those blocks). Code is not put in code. It is done with the commands of the browser, so it is in the undo history; a few cases that a browser does not do as code (for example in bold text) are done in the DOM, and the undo history does not have those. In Markdown it is backticks, with a longer fence when the code has a backtick in it; Markdown has no formatting inside code, so what is bold or a link in it is plain there.

The box can be set with CSS variables on the editor or on a page above it: `--aurebesh-code-bg`, `--aurebesh-code-color`, `--aurebesh-code-border`, `--aurebesh-code-padding` and `--aurebesh-code-radius`. The box has a thin border (so that code in a text with a grey background still shows), and a line of code that wraps keeps its box on both lines.

**Superscript** (`sup`, `Mod+.`) and **subscript** (`sub`, `Mod+,`) do not go together: the one applied last stays, also in a browser that would keep both. They are `<sup>` and `<sub>` in the HTML and in Markdown (which has no syntax for them, so it stays HTML), a quarter smaller than the text around them, and they do not change the height of the line, also in big text or in a heading. The buttons are not in the default toolbar; add `sub` and `sup` after `strike`.

## Clearing one kind of formatting

The `clear` item takes away all formatting of the selected text. The `clearStyle` item (a button with a list, an eraser) takes away only one kind and leaves the rest: **bold**, **italic**, **underline**, **strikethrough**, **text colour** or **highlight** (and *Clear formatting* for everything). A kind that the selected text does not have is greyed out. It works on the selected text; where only part of it has the formatting, all of it ends up without. `Mod+\` clears all formatting from the keyboard; bold, italic, underline and strikethrough already have their own shortcuts, which toggle them. It uses the commands of the browser, so every step is in the undo history (taking away something that only part of the text has is two steps).

## Underline and strikethrough: the kind of line and its colour

The `underline` and `strike` items (`Mod+U`, `Mod+Shift+X`) draw a single line, as before. Two items next to them, `underlineStyle` and `strikeStyle` (a button with a list), give the line another look:

- **Underline**: *solid*, *dashed*, *dotted*, *double* or *wavy*, and a **colour** for the line that differs from the colour of the text.
- **Strikethrough**: a *single* or a *double* line, and a colour.

The colour is from the palette of the editor, or *Automatic* for the colour of the text. It acts on the selected text, which gets the line first when it has none, and with the caret in an underlined or struck-through piece of text it acts on all of it. The current kind is marked in the list.

The text stays in `<u>` or `<s>` and the look is two properties on it, so the text still has its line where the styles are not read (a mail client, Markdown):

```html
<u style="text-decoration-style: wavy; text-decoration-color: #dc2626">check this</u>
<s style="text-decoration-style: double">gone</s>
```

The sanitizer allows `text-decoration-style` (`double`, `dashed`, `dotted` or `wavy`) and `text-decoration-color` (a hex or `rgb()` colour) on `u`, `s`, `strike` and `del`, and nothing else. In Markdown the line is `<u>text</u>` and `~~text~~`: the kind of line and the colour are not kept. The look is a direct DOM edit, so the browser's undo does not take it back (the line itself it does). A line above the text (overline) and the thickness of a line are not there.

## Emoji

The `emoji` item (in the default toolbar, next to the horizontal line) opens a picker: a search box, the groups (smileys, people and gestures, animals and nature, food and drink, activities, travel and places, objects, symbols and flags), the ones used last on top, and a skin tone for the hands and the people. A click puts the emoji at the caret and the picker stays open for the next one; Escape closes it. With the keyboard: Arrow Down goes from the search box into the list, the arrow keys move, Enter picks, Home and End go to the first and the last.

- **Over six hundred common emoji**, each with a name and some words in **English and Dutch**. The search looks in both, from the start of a word, with any case and without accents: `thumbs`, `duim` and `DUIM` all find 👍. The names under the pointer follow the language of the editor (Dutch has its own, every other language shows the English ones).
- **Short codes**: type a colon and two letters after a space (`:smi`) and a list shows what matches; the arrow keys and Enter (or Tab) pick one, Escape closes it. `:smile:` becomes the emoji as soon as the last colon is typed. A colon in a sentence (`Note: this`, `10:30`) is left alone. With the `slash` menu on, `/emoji` starts the list.
- **Only characters**: the HTML has the emoji itself, so it is also in the Markdown, the text and the Word document, and the sanitizer has nothing to do with it. The skin tone is the modifier after the character.
- **Loaded when it is used**: the emoji are a part of their own (about 42 KB, 17 KB gzipped, with the picker) that is fetched when the picker is opened or the first colon is typed. An editor that never uses them never has them. The same data is in `aurebesh/emoji` (`EMOJI_GROUPS`, `searchEmoji`, `withTone`, `emojiName`) for your own use.
- `emoji: false` turns the short codes and the slash item off (the toolbar item is yours to leave out); `exec('emoji', '😀')` puts one in the text.

## Mentions

Mentions put a person in the text: type `@` at the start of a line or after a space, and a list of people opens. What is typed after the `@` narrows the list, the arrow keys and Enter (or a click) pick one, and Escape closes it. The editor knows nobody: the application gives it a function that finds people, so the list can come from a directory, an API or a short array.

```js
new Aurebesh(element, {
  mentions: {
    // the people for what is typed after the @ ('' straight after it); it can return a promise
    search: async (query) => {
      const found = await fetch('/api/users?q=' + encodeURIComponent(query)).then((r) => r.json());
      return found.map((u) => ({ id: u.id, name: u.name, description: u.team })); // description is optional
    },
    // trigger: '@', limit: 8
  },
});
```

- **In the text** a mention is `<span data-mention="id">@Name</span>`, one piece: Backspace takes it away whole, and typing next to it does not go into it. The id is yours (letters, digits and `. _ - @ : +`, up to 64 characters); the sanitizer keeps `data-mention` with a valid id and nothing else on that span. The HTML has no styles of its own: the editor shows a mention as a chip, and `mentionCss` is that look for the page that shows the HTML (the colour is `--aurebesh-accent`).
- **Who was mentioned**: the `mention` event (`on('mention', fn)`, a DOM event on `<aurebesh-editor>`, `onMention` in React, `@mention` in Vue, `(mention)` in Angular) gives `{ id, name }` when somebody is picked. `getMentions()` lists everybody who is in the text now, each once, so a notification can be sent when the text is saved. `mentionsIn(element)` does the same for an element that you filled with saved HTML (for example in jsdom on a server).
- **Undo**: a pick is one step for `Ctrl+Z`, together with the space that comes after the chip.
- **Several searches**: a search that is slow does not overwrite the answer of a newer one, and the list closes when nobody is found. `@` in the middle of a word (an address) and in code does not open the list.
- **Pasting**: a mention that is copied inside the editor stays a mention.
- **Markdown, plain text and Word**: a mention is the text of the chip (`@Name`); the id is not in them, so a Markdown round trip gives text. Store HTML to keep the people.

## Comments

Select some text and add a comment: the text is marked, and the comment, with the replies to it, is in a panel of the sidebar. Without a `toolbar` of your own the toolbar gets two items, `comment` (start a comment on the selected text; `Ctrl+Alt+M`) and `comments` (opens the panel); with your own toolbar, add them where you want them.

```js
const editor = new Aurebesh(element, {
  comments: {
    author: { id: 'u42', name: 'Ann Smith' }, // who is writing in this editor
    threads: savedThreads, // what was saved before (optional)
  },
});
editor.on('comments', (threads) => save(editor.getHTML(), threads)); // all the threads, after every change
editor.on('comment', ({ action, thread, message }) => notify(action, thread, message)); // what happened
```

- **In the text** a comment is a mark: `<span data-comment="id">piece of text</span>`, the same id on every piece when the text runs over more blocks. The mark goes along with the text when it is saved, copied and loaded again; the sanitizer keeps `data-comment` with a valid id and nothing else on that span. The editor shows it as a highlight (the comment that has the caret is stronger, and a resolved one has none); `commentCss` is that look for a page that shows the HTML, and the colour is `--aurebesh-comment`.
- **The threads are not in the HTML.** A thread is `{ id, messages: [{ id, author: { id, name }, text, created }], resolved? }`: the first message is the comment, the others are the replies, and `created` is an ISO date. The editor keeps them in memory; the application gives them at the start (`comments.threads`, or `setComments(threads)`) and saves them when the `comments` event fires. Store them next to the HTML: the id of a thread is what links them. `getComments()` gives them at any moment, and what is not valid (an id that is not a plain name, a thread without a message, a text that is too long) is left out.
- **Events**: `comments` has all the threads; `comment` tells what happened, `{ action, thread, message }`, with the action `add`, `reply`, `resolve`, `reopen`, `delete` or `deleteMessage`, so that you can send a notification. On `<aurebesh-editor>` they are DOM events; in React they are `onComment` and `onComments`, in Vue `@comment` and `@comments`, in Angular `(comment)` and `(comments)`.
- **From code**: `addComment(text)` writes a comment on the text that is selected and returns the thread (or `null` when no text is selected or the editor is read-only).
- **The panel** lists the threads in the order of the text. A click on the quote at the top of a thread selects that text, and the caret in the text makes its thread the active one. A thread can be answered (`Ctrl+Enter` sends), resolved (it moves under *Resolved*) and opened again. Only the messages of `author` can be deleted; deleting the only message deletes the thread and the mark. Everything that is written is shown as plain text.
- **Undo**: adding a comment (the mark) and deleting one are steps for `Ctrl+Z`. The thread itself is not in that history: when the mark is undone the thread stays, now with the note that its text was removed, and it is attached again when the mark comes back with redo.
- **A thread whose text is gone** (the text was deleted) stays in the panel with that note, so that nothing written is lost; delete it to remove it.
- **A read-only editor** shows the comments, but cannot start one (a comment is a mark in the text).
- **Markdown, plain text, Word and print**: the marks and the threads are not in them, only the text.
- **Not yet**: comments in code blocks, mentions inside a comment, and tracked changes (the next step of the review features).

## Suggestions (tracked changes)

In suggestion mode what is typed is marked as an insertion, and what is deleted stays in the text, marked as a deletion. Somebody can then accept or reject each change, one at a time or all at once, in a panel of the sidebar. It is how a reviewer changes a text without losing the original.

```js
const editor = new Aurebesh(element, {
  suggestions: {
    author: { id: 'u42', name: 'Ann Smith' }, // who is writing in this editor
    enabled: false, // start in suggestion mode (default: off)
  },
});
editor.on('suggestion', ({ action, suggestion }) => notify(action, suggestion)); // accepted or rejected
editor.on('suggesting', (on) => showMode(on)); // the mode was switched on or off
```

Without a `toolbar` of your own the toolbar gets two items: `suggest` (the switch, `Ctrl+Shift+E`) and `suggestions` (opens the panel); with your own toolbar, add them where you want them.

- **In the text** a change is a mark: `<span data-suggestion="id" data-kind="insert" data-author="u42" data-name="Ann Smith" data-date="2026-10-22T09:30:00.000Z">text</span>`, with `data-kind="delete"` for a deletion. A replacement is a deletion and an insertion with the same id. The marks are in the HTML, so there is nothing else to save: the list is made from the text. The sanitizer keeps these attributes when they are valid and nothing else on the span. Typed text that follows other typed text of the same author is one insertion, and so is deleting a few characters in a row.
- **What is tracked**: typing, Backspace and Delete, cutting, pasting (as text), dropping, an input method and a correction of the spelling. **Not tracked**: line breaks (Enter and Backspace between paragraphs), formatting, tables, pictures, mentions and everything that the toolbar does: those are done as they always are, also in suggestion mode.
- **Your own insertion** that you delete is simply removed (it was never part of the text); text of somebody else's insertion that you delete is marked as deleted inside it.
- **The panel** lists the changes in the order of the text, with the author and the date, a replacement as one card (*Deleted* and *Added*), *Accept* and *Reject* per change and *Accept all* and *Reject all*. A click on the text in a card selects it in the text, and the caret in a change makes its card the active one. Accepting or rejecting changes the text, so a read-only editor shows the list but cannot settle a change. The application decides who may accept: the editor does not know about roles, so only show the panel, or call the methods, to those who may.
- **From code**: `isSuggesting()`, `setSuggesting(on)`, `getSuggestions()` (the list: `id`, `kind` `insert`, `delete` or `replace`, `author`, `date`, `inserted`, `deleted`), `acceptSuggestion(id)`, `rejectSuggestion(id)`, `acceptAllSuggestions()` and `rejectAllSuggestions()`. On `<aurebesh-editor>` the events are DOM events; in React they are `onSuggestion` and `onSuggesting`, in Vue `@suggestion` and `@suggesting`, in Angular `(suggestion)` and `(suggesting)`. `suggestionCss` is the look (green and underlined, red and struck through; `--aurebesh-insert`, `--aurebesh-delete`) for a page that shows the HTML.
- **Undo**: each step of typing or deleting that follows another within a moment is part of it, so `Ctrl+Z` takes back a word and not a letter. Accepting and rejecting are steps too.
- **Markdown and Word**: the text as it reads when everything is accepted (what was deleted is gone), because those formats have no marks for it. HTML and printing keep the marks, so a printout shows the changes.
- **How it works**, because it explains the limits: the browser makes the edit, and in the `input` event what changed is worked out from the text before and after, and turned into marks. That is the same for every way of editing, and it is why only text is tracked. Pasted formatting is lost (the text goes in as an insertion).

## Callouts

A callout is a block that stands out: a note, a tip, a warning. Add the `callout` item to the toolbar for a button with the types (it puts the blocks of the selection in one, changes the type of the one the caret is in, and takes it away with *No callout*), or type `/` at the start of a line for the slash menu, which also has the headings, the lists, the quote, the code block and the divider. Type to narrow it, arrow keys and Enter to pick, Escape to close; it is a listbox, and the text area names the active option with `aria-activedescendant`.

The types are the ones GitHub knows: `note`, `tip`, `important`, `warning` and `caution`, each with an icon and a colour. Enter on an empty last line leaves the callout, and Backspace at its start takes it away (the text stays). Wrapping and unwrapping are one step for undo.

```js
new Aurebesh(el, {
  toolbar: [...DEFAULT_TOOLBAR, 'callout'],   // the slash menu is on when there is a callout item; slash: false turns it off
  callouts: [{ id: 'deal', label: 'Deal', color: '#ff0066' }, { id: 'note' }],  // your own types; default: the five above
});
```

A callout is plain HTML, and the colour is a CSS variable, so it can be changed in CSS as well as in the options:

```html
<div data-callout="warning"><p>Check the <strong>settings</strong> first.</p></div>
```

```css
:root { --aurebesh-callout-warning: #b45309; --aurebesh-callout-radius: 12px; }
```

The editor styles callouts itself. On a page where you only show the HTML, use `calloutCss()` (with `DEFAULT_CALLOUTS` or your own types) to get the same CSS as a string and put it in a `<style>`. A `CalloutDef` is `{ id, label?, color?, icon? }`: the `id` is a name of up to 20 letters, digits and hyphens, the `color` a hex or `rgb()` value, the `icon` one of `note`, `tip`, `important`, `warning` or `caution` (default `note`).

The sanitizer allows `data-callout` on a `div` when the value is such a name, and nothing else of it (no classes, no styles). The type is only visual: the colour and the icon are not read out, so write the word in the text ("Warning: …") when it matters. In Markdown a callout is an alert, `> [!WARNING]` followed by the quote, and an alert is read back as a callout; in text it is its content. The empty paragraph that the editor keeps beside a callout at the start or the end of the text, to be able to type there, is not in the HTML you get.

## Counter, limit and ready

```js
const editor = new Aurebesh(el, { counter: true, maxLength: 500 });
editor.on('ready', (ed) => {});        // once, when the editor is built (also for a listener added later)
editor.on('count', ({ characters, charactersNoSpaces, words }) => {});
await editor.whenReady();
editor.getStats();                     // { characters, charactersNoSpaces, words }
editor.getText();                      // plain text: line break between blocks, tab between table cells
editor.setMaxLength(300); editor.setCounter(false); editor.isOverLimit();
```

- Characters are counted as people count them (an emoji or a letter with accents is one; line breaks are free). Words use the browser's word segmentation, so Chinese and Japanese work too.
- With `maxLength`, typing, dropping and pasting stop at the limit (a paste that doesn't fit is inserted as plain text, cut off) and a message shows. Deleting always works. Text set with `setHTML()` or the `value` is never cut off; it is marked in red and, in a `<form>`, the field is invalid (`validity.tooLong`).
- Web component: attributes `maxlength="500"` and `counter`, events `ready` (detail: the instance) and `count` (detail: the stats). React: props `maxLength`, `counter`, `onReady`, `onCount`. Vue: props `max-length`, `counter` and events `@ready`, `@count`.
- Text input through an input method (IME) cannot be cancelled while composing; the limit is then enforced by the validity check.
- Texts are `ui.words.*`, `ui.characters.*` and `ui.limitReached` in `labels`.

## Page format

By default the editor is responsive: as wide as its container. A page format makes it show a sheet of a fixed size on a grey desk, so you see the document the way it will be printed or shown.

```js
new Aurebesh(el, { page: 'a4' });
editor.setPage('ticket-80');                        // or in code later; setPage(null) goes back to responsive
editor.setPage({ format: 'a4', orientation: 'landscape', margin: '15mm' });
editor.setPage('600px');                            // a width: 600, '600px', '80mm', '21cm', '8.5in', '300pt'
```

```html
<aurebesh-editor page="a4"></aurebesh-editor>
<aurebesh-editor page="a4" page-orientation="landscape" page-margin="15mm"></aurebesh-editor>
<aurebesh-editor page="80mm"></aurebesh-editor>
```

- **Presets**: `a3`, `a4`, `a5`, `a6`, `letter`, `legal` (paper, with a height) and `ticket-80`, `ticket-58` (thermal rolls: 80 / 58 mm wide, as long as the content), plus `responsive`. Each has a margin of its own (20 mm for A4, 4 mm for an 80 mm ticket); `margin` overrides it with one to four lengths, like CSS padding. A width you give yourself has no height. Anything that is not a plain number or a length in px, mm, cm, in or pt is refused.
- **Page breaks**: for paper with a height, a line marks the end of every page, and `editor.getPageCount()` tells how many pages the content takes. It is an approximation: text is not moved to keep a line or a table together, so a line can straddle the mark. Continuous paper (tickets) and responsive have no page breaks.
- **Not in the HTML**: the format is a setting of the editor, not part of `getHTML()`; your app stores it next to the document. The `page` event (`editor.on('page', ...)`, or a `page` CustomEvent on the element; React `onPageChange`, Vue `@page-change`) tells you when it changes, also when a user picks one in the toolbar.
- **Toolbar**: add the `page` item (not in the default toolbar) for a select with all presets, and `orientation` for a button that turns the sheet between portrait and landscape: `toolbar: ['page', 'orientation', '|', 'bold', ...]`. The button is only on for paper with a height; picking another paper keeps the sheet turned the way it is. In code: `editor.setPageOrientation('landscape')`.
- **Print and PDF**: `editor.print()` opens the print dialog with the right paper size and margins (choose "Save as PDF" there). `editor.getPrintHTML()` gives a standalone HTML document with that `@page` size, for a server that makes PDFs: `page.pdf({ preferCSSPageSize: true })` in Puppeteer or Playwright gives A4 pages for an A4 format. A ticket gets one page of its width and the length of the text: browsers cannot say "as long as needed" in `@page`, so that length is measured. Code colours are not printed, and `print()` needs a page whose content security policy allows an inline `srcdoc` frame.
- The sheet is as wide as the paper (an A4 sheet is 794 px). In a container that is narrower the sheet shrinks to fit, and then the page breaks are no longer where the paper would break.

## Tables: merging cells and column widths

- **Merge**: select across cells by dragging and press *Merge cells* in the table tools row; the text of the cells is kept, one after the other. The selection is read as a rectangle, and a merged cell that sticks out of it is taken in. **Split** turns a merged cell back into single cells (the text stays in the first). Both buttons are only on when they can do something. Merging and splitting are part of the undo history.
- **Rows and columns** keep working in tables with merged cells: a row or column added inside a merged cell makes it bigger, one added beside it gets matching cells, and deleting shrinks a merged cell instead of breaking the table.
- **Handles** appear on the table that has the caret (or the pointer), made with pointer events so that they work with a mouse, a finger and a pen, and bigger on a touch screen: on every border between two cells a handle to drag the **column** wider or the **row** taller (a row is never lower than 24px; its height is stored as `<tr style="height: 80px">`), and a **grip** at every row and every column. Drag a grip to **move** the row or the column (a line shows where it goes; one step for undo; a column keeps its width), or tap it to **select** the whole row or column, which is also how to select cells on a touch screen. A row or column cannot move past a cell that is merged over several rows or columns; the editor says so. The *Move row up/down* and *Move column left/right* buttons in the table tools do the same from the keyboard (they are off where the move is not possible).
- **Selected cells** are shown with a frame, so it is clear what *Merge* and the cell properties work on. The handles and frames are in a layer over the text, not part of it, and not in the HTML.
- **Column widths**: drag the border between two columns (the pointer changes). Widths are stored as percentages in a `<colgroup>` (`<col style="width: 40%">`), so the table keeps its proportions when the editor is resized; a column never gets narrower than 5%. Dragging is a direct DOM edit, so Ctrl+Z does not undo it, and it needs a mouse or pen (not touch yet). Adding or deleting a column keeps the other widths in proportion.
- **Table width, alignment and column width**: the *Table width* button in the table tools opens a small box. All are optional: a table has the full width, sits on the left and has equal columns until you give it something else.
  - **Table width**: a number with `%` (of the text) or `px`; empty, or *Full width*, is the full width again. It is stored as `<table style="width: 600px">` or `width: 80%` (10–100%, 50–4000px), and a table in px is never wider than the editor.
  - **Alignment**: a table that is narrower than the text sits on the *Left* (the default), in the *Middle* or on the *Right*. It is stored as auto margins: `margin-left: auto; margin-right: auto` for the middle, `margin-left: auto` for the right.
  - **Column width**: the column with the caret, in percent of the table (5–95%). The other columns share the rest in the proportion they had, and each keeps at least 5%. *Equal columns* gives every column the same width again. The widths go in the same `<colgroup>` as dragging a border.
  - From code: `exec('tableWidth', '600px')`, `exec('tableWidth', '80%')` or `exec('tableWidth', '')`, `exec('tableAlign', 'center')` (`left`, `center`, `right`), and `exec('colWidth', '30')` or `exec('colWidth', '')`, on the table with the caret. Each change is one step for undo.
  - **Word**: the width and the alignment go along to a Word document, and come back when one is opened (the width as a percentage of the text; a table as wide as the text, or one without a width, gets none).
- **Cell properties** work on the cells that are selected (drag over them, or the one under the caret) in the same row of table tools: a **background**, a **border** (width: none, thin, medium or thick; and a colour), the **horizontal** alignment (left, centre, right) and the **vertical** one (top, middle, bottom). A button that is on shows it, and clicking it again takes it away. Every change is one step for undo, and the cells stay selected so the next change goes to the same ones. They are written as `style` on the `<td>`/`<th>` (`background-color`, `border`, `text-align`, `vertical-align`) and only those, with colours as hex or `rgb()`.
- **Keyboard**: Tab and Shift+Tab walk the cells (Tab in the last cell adds a row; Shift+Tab in the first goes to what is before the table). Up and Down move to the cell above or below *on the screen*, from the top or bottom line of a cell, with the caret staying about where it was from side to side; in a table with merged cells the browsers go by the order of the HTML instead, which ends up beside the cell. Past the edge of the table they go on to the block after or before it. Left and Right at the edge of a cell go to the next cell as before.
- **Copy and paste rows and columns**: *Copy row* / *Copy column* copy the rows or columns the selection reaches; *Paste row below* / *Paste column right* put them in the table around the caret, also in another table of the page (a copied row of three cells in a table of two columns loses the third; a shorter one is filled up). Each paste is one step for undo. A merged cell is pasted as one plain cell, and where a merged cell reaches into the new row or column it grows, as when adding one. What was copied is also put on the clipboard as a table and as tab-separated text, for a spreadsheet or another document (where the browser allows it).
- **Caption**: the *Table caption* button adds a `<caption>` above the table with the caret in it, and takes it away again (also from inside the caption). Enter or Tab in the caption goes on to the first cell, so it stays one line.
- The sanitizer keeps `colspan`/`rowspan` (plain numbers), `<col>` widths in percent, and the width of a `<table>` in px or percent with auto margins; a `<colgroup>` without usable widths (Word writes one) is removed. Markdown cannot merge cells: the text goes in the first position a merged cell covers, the rest stays empty.

## Opening files: Word, HTML, Markdown and text

The `import` toolbar item (an open folder; it is not in the default toolbar, add it where you want it) opens the file picker of the browser, and `editor.importFile(file)` does the same from code. The file takes the place of what is in the editor, as one step for undo, and its name (without the extension) becomes the name of the files that are exported, so *open, edit, export* gives a file with the name it had. There is no saving into the file that was opened: a browser does not allow that everywhere, so saving is the export (a download).

```js
const result = await editor.importFile(file); // a File or a Blob; { name } for a Blob
// { name: 'report.docx', format: 'docx', warnings: ['The footnotes and endnotes are not imported.'] }
editor.on('imported', ({ name, format, warnings }) => {});
```

- **Formats**: `.docx` (Word), `.html` and `.htm` (sanitized like any HTML), `.md` and `.markdown`, `.txt`, and what a plugin reads (below). An old `.doc` is refused with the advice to save it as `.docx`.
- **Word comes over with**: headings (the styles *Heading 1* to *9* and *Title*; deeper than three becomes the third level), paragraphs with their alignment, indent and direction, quotes, **text formatting** (bold, italic, underline, strikethrough, superscript, subscript, colour, highlight and shading, size, font, capitals; what is only the default of the document is not written on every piece of text), **lists** (bulleted and numbered, nested, also lists that come from a style), **links** (also those in fields), **tables** (header rows, merged cells in both directions, column widths, cell shading and vertical alignment, lists and tables in cells), **pictures** (PNG, JPEG, GIF and WebP, with their size and description) and the **size of the page** (used when the editor has a page format). Text boxes come over as a box (`<aside>`) after their paragraph.
- **Comments and tracked changes**: with the `comments` option the comments of the document become threads (with the replies, who wrote them and when, and whether the thread was settled), on the text they are about. With the `suggestions` option the tracked changes become suggestions; without it they are accepted (the text as it reads when all changes are accepted), so that deleted text does not come over as text.
- **Not imported**, and told in `warnings`: headers and footers, footnotes and endnotes, fields other than links (a table of contents is its text), charts, drawings, embedded objects, pictures in other formats (EMF, WMF, BMP) or larger than 8 MB, and the exact layout (styles as such, spacing, columns of the page, page breaks). Reading a Word document is not lossless, and writing one (the export) is not either: the file you save is made from what the editor has.
- **Safe to open**: the HTML goes through the sanitizer of the editor. A ZIP file that unpacks to something huge is refused (at most 5000 files, 64 MB for one and 256 MB together, 50 MB for the file itself), as is XML with a definition of its own (the way to blow up entities). Compressed files are read with `DecompressionStream`, which every current browser has; there is no library.
- **A plugin can read more formats**: `import` in a plugin is an object by the extension of the file (`pdf`), with a function that gets the file and gives the HTML, or `{ html, page?, comments?, warnings? }`. A format that the editor reads itself can be replaced the same way.
- **From code**: `fromDocx(bytes, { comments, changes: 'accept' | 'mark', images, maxImageSize })` is exported, and gives `{ html, title, page, comments, warnings }` without an editor (the browser has to give a `DOMParser`; on a server use jsdom).

## Export: PDF, Word, HTML, Markdown and text

The `export` item (a button with a list; in the demo it is under *Geschiedenis*) saves the content as a file, and `editor.export(format, { filename?, title? })` does the same from code (`editor.exec('export', 'docx')` too):

| Format | What it makes |
| --- | --- |
| `'docx'` | A **Word document** (`.docx`), made in the browser without a library (see below) |
| `'pdf'` | Opens the **print dialog** on the content, on its paper (the page format, margins, orientation); *Save as PDF* there makes the file |
| `'html'` | A standalone page (`.html`) that looks as the editor does, with the page format as its paper |
| `'markdown'`, `'text'` | `.md` and `.txt` |
| a format of a plugin | `.<name>`, made by the plugin (see below); it is in the list too |

`exportName` (an option) is the name of the files without the extension, and the title of the document in them; the default is `document`. A name that a file system would refuse (`/ : * ? " < > |`) is cleaned. `editor.exportFormats()` lists the formats, `editor.toDocx({ title?, images? })` gives the Word document as a `Blob` (to send somewhere, not to save), and `toDocx(html, options)` and `download()` are exported for code that has no editor (they need a DOM: a browser, or jsdom on a server).

**Why PDF goes through the print dialog.** A browser has no way to write a PDF of a page except through its own print function, which is also the only one that is exact: it draws the content as the page does (all scripts, fonts and emoji, vector text that can be searched and selected, the page format as the paper) and adds nothing to your bundle. A PDF writer in the page would have to lay the text out again, with one font per file and no right-to-left, and would not look like the editor. If you need a PDF file made without the dialog, make it on a server from `getPrintHTML()` (Puppeteer or Playwright: `page.pdf({ preferCSSPageSize: true })`), or plug a library in as an export format of a plugin. A plugin's `export` gives a `Blob` (or a text, also late), and a name that the editor has (`pdf`) is then made by the plugin instead of the print dialog:

```js
definePlugin({
  name: 'pdf-file',
  setup: (ctx) => ({
    export: { pdf: async () => await myPdfLibrary.fromHtml(ctx.editor.getPrintHTML()) }, // a Blob
  }),
});
```

The same goes for any other format (`rtf`, `odt`, `epub`...): `export: { odt: () => blobOfTheFile }` makes *odt* a choice in the list, saved as `document.odt`.

**What the Word document keeps.** Headings (heading 1 to 3 styles), paragraphs and their alignment and direction, bold, italic, underline (and its kind and colour: solid, dashed, dotted, double, wavy), strikethrough (double too), superscript, subscript, text colour, highlight, size, font, inline code, links, bullet lists, numbered lists (each starts again, and keeps its start number), task lists (with their boxes), nested lists, quotes, code blocks, rules, callouts (with their type written out, since the colour alone does not say it), tables (merged cells, column widths, cell borders and shading, the header row, the caption), rows of columns (as a table without borders, with their widths), and pictures (with their description). The page format of the editor is the page of the document (A4 with a margin of 25.4 mm without one), and the font and size of the text are the editor's. The text goes in a ZIP of XML (`.docx`) that is checked in the tests for well-formed XML, the order of the elements that Word wants, and the numbers that refer to each other; it has not been opened in every version of Word, so if one says that a file is unreadable, send us the file.

What it leaves out: columns of text (the `columns` item), the language of a code block, the colours of code, a letter spacing, and the style of a border other than single. A picture goes in as PNG, JPEG, GIF or BMP; other kinds (SVG, WebP) are drawn to PNG through the browser first. **A picture that is not in the HTML itself** (it has an address) is fetched when the document is made; if its host does not allow that (CORS), it is a line with its description instead, and `toDocx({ images: false })` leaves all of them out (see *Network access*). In a read-only editor, in the HTML and Markdown views, and for an empty text, export works as well.

## HTML, Markdown and text: in and out

```js
editor.getHTML();                 // clean, sanitized HTML (the default, and what `change` emits)
editor.getMarkdown();             // GitHub-flavoured Markdown
editor.getText();                 // plain text
editor.getValue('markdown');      // any of 'html' | 'markdown' | 'text'

editor.setHTML('<p>Hello</p>');
editor.setMarkdown('# Hello\n\n- **bold** item');   // Markdown in
editor.setValue('# Hello', 'markdown');              // the same, by format: 'html' | 'markdown' | 'text'
import { toMarkdown, fromMarkdown, toText } from 'aurebesh'; // the same for any string (needs a DOM)
```

- **Markdown in** is read as GitHub-flavoured Markdown and goes through the sanitizer like any HTML, so Markdown that contains HTML (`<script>`, `onerror=`, `javascript:` links) cannot bring anything unsafe in. Like `setHTML` it does not send `change`. `fromMarkdown(md)` gives the sanitized HTML for a string without an editor.
- `setValue(text, 'text')` makes a paragraph of each block of lines and a line break of each other line; nothing in it is read as markup.
- Web component: `el.markdown` (read and write), `el.text`, and `format="markdown"` (or `"text"`) makes a surrounding `<form>` submit that format.

**Markdown-first.** With `valueFormat: 'markdown'` the editor works in Markdown: `value` is Markdown, `getValue()` and `setValue()` use it by default, and `change` sends Markdown. `getHTML()` still gives HTML. On the element it is the `value-format="markdown"` attribute; then `el.value` is Markdown, the text inside the element is the initial Markdown, and a form submits Markdown. The wrappers need nothing special: React, Vue and Angular take `options={{ valueFormat: 'markdown' }}` and then `value` / `v-model` / `[(value)]` are Markdown.

```html
<aurebesh-editor value-format="markdown"># My notes

- one
- two</aurebesh-editor>
```

**Writing in Markdown or HTML: the views.** The `modes` option puts a small switch in the footer, on the right (the word and character counts stay on the left): **Editor**, **HTML** and **Markdown**. The HTML and Markdown views show the content as text that you can edit; what you type replaces the content of the editor (after a short pause, when the field loses the focus and when you switch back), and it is sanitized like any HTML. The toolbar is out of use while a source view shows, since it works on the text of the editor. The HTML view is formatted to read: each block on a line, and the blocks in a block (a list, a table) indented; the text in a paragraph and what is in a code block are left as they are. Typing HTML with your own line breaks and indent is fine, the white space between blocks is taken out again, so `getHTML()` is the same as always. `formatHtml(html)` and `compactHtml(html)` are exported, to show or to tidy HTML in the same way elsewhere.

```js
new Aurebesh(el, { modes: true });                      // Editor | HTML | Markdown
new Aurebesh(el, { modes: ['markdown'] });              // Editor | Markdown
new Aurebesh(el, { modes: true, mode: 'markdown' });    // start in the Markdown view
editor.getMode(); editor.setMode('html');               // from code
editor.on('mode', (mode) => {});                        // 'editor' | 'html' | 'markdown'
```

On the element: `<aurebesh-editor modes>` (all three), `modes="markdown"` or `modes="html,markdown"`, `mode="markdown"`, and a `mode` event. Together with `value-format="markdown"` this gives an editor for Markdown content that can be written visually or as text. Switching to the Markdown view of a text with things Markdown cannot hold (colours, columns...) shows a note, because going back may change it. The texts are in the `ui.mode.*` labels.

### What a Markdown round trip keeps and loses

Markdown to HTML to Markdown gives the same Markdown for what the editor writes itself (the tests check this). Written by hand, Markdown is normalised: `*a*` and `_a_` both come back as `*a*`, a setext heading (`Title` over `=====`) as `# Title`, `*` and `+` bullets as `-`, and a soft line break in a paragraph as a space. A line break made with `Shift+Enter` is two spaces and a new line (`one  ⏎two`), or a backslash at the end of the line; in a heading and in a table cell, which have only one line, it is `<br>`, which is read back as a break too.

| | Read from Markdown | Written to Markdown |
|---|---|---|
| Headings | `#` to `######` and underlined | `#` to `######` |
| Text | **strong**, *emphasis*, `~~strike~~`, `` `code` ``, backslash escapes, entities, hard breaks (two spaces or `\`) | the same |
| Links and images | inline, reference (`[a][r]` with `[r]: url`), `<automatic>`, bare `https://` and `www.` links, titles | inline, with the title |
| Lists | bullet and numbered, nested, tight and loose, lazy continuation | the same; the start number of a numbered list is not kept |
| Blocks | quotes (nested), fenced and indented code, horizontal lines, tables with their alignment (`:---`, `:---:`, `---:`) | the same |
| HTML | read and then sanitized: what the editor knows stays (`<u>`, `<sub>`, `<sup>`, `<br>`, tables...), the rest is removed | `<u>`, `<sub>` and `<sup>` stay inline HTML |
| **Lost** | footnotes, `h4` to `h6` as such, raw HTML the sanitizer does not allow | colours, fonts and sizes, text alignment, indent, columns and page, merged table cells (the text stays in the first cell), cell backgrounds, borders and vertical alignment, and table captions (the horizontal alignment of a column is kept, from its header cell); a video becomes a link |

Markdown cannot express what the editor can, so an editor with colours or columns is better stored as HTML; Markdown is for content that is Markdown by nature (documentation, notes, READMEs).

## Right-to-left languages (Arabic, Hebrew, …)

- **Automatic**: every paragraph, heading, list item and table cell takes its direction from its first strong letter, so Arabic and Hebrew are right-to-left (and aligned right) without doing anything, and a document that mixes languages works. Code blocks always stay left-to-right.
- **Explicit**: the `rtl` and `ltr` toolbar items (not in the default toolbar; add them to `toolbar`) set `dir` on the selected blocks; clicking the active one goes back to automatic. For a list the direction is set on the whole list, so the bullets move too. This is a direct DOM edit, so the browser's undo does not cover it.
- **The editor itself**: it follows the page, so `<html dir="rtl">` mirrors the toolbar, quote bar and popovers. Set `dir: 'rtl'` (option) or `dir="rtl"` (attribute) to do it for one editor.
- Pasting keeps `dir="rtl"` from Word and Docs; the `dir="ltr"` they put on every paragraph is dropped, so a pasted Hebrew paragraph still finds its own direction.
- The sanitizer keeps `dir` (only `ltr`/`rtl`) on blocks. Counting words and characters works for these scripts; Markdown and text output keep the letters, but Markdown has no way to express direction, so that is dropped.

## Texts and languages

The texts of the editor (tooltips, popovers, the footer, messages) come in these languages: **English** (`en`, the default and the reference), **Nederlands** (`nl`), **Deutsch** (`de`), **Français** (`fr`) and **Español** (`es`).

**Which language it uses**, in this order:

1. the `language` option (or the `language` attribute, or the `language` prop of the React, Vue and Angular wrappers): `'nl'`, `'de-AT'`... A tag is matched on its first part; a language that is not built in gives English.
2. the `lang` of the element or of the page (the nearest `lang`, `<html lang="nl">` for example). The page says what its language is, so the editor follows it.
3. the languages of the browser, in the order the user has them (`navigator.languages`); the first one that is built in.
4. English.

```ts
new Aurebesh(el);                              // follows the page or the browser
new Aurebesh(el, { language: 'de' });          // pinned
new Aurebesh(el, { labels: { bold: 'Extra fett' } });   // override just some texts, in any language
import { LABELS_NL, LANGUAGES, resolveLanguage } from 'aurebesh';
new Aurebesh(el, { labels: LABELS_NL });       // a whole language, as before
```

```html
<aurebesh-editor language="fr"></aurebesh-editor>   <!-- or lang="fr", or nothing: the browser -->
<AurebeshEditor language="nl" />                       <!-- React; Vue: :language="..."; Angular: language="..." -->
```

On the element, changing `language` builds the editor again and keeps the text. `editor.getLanguage()` tells what was chosen. Single labels (`labels`) always win over the language; keys without a prefix are toolbar button names, `ui.*` and the other keys with a dot are texts in popovers and the status line. Error messages for bad links or files stay English.

### Adding a language

Translations are one small file each, and a pull request with one is welcome.

1. Copy `src/locales/en.ts` to `src/locales/<code>.ts` (the code is the ISO 639-1 one: `it`, `pt`, `pl`...) and rename the constant to `LABELS_<CODE>`.
2. Translate the **values** only. Leave the keys as they are, keep the `{name}`, `{count}` and `{max}` placeholders, and keep every key: if a text can stay the same (`'page.a4': 'A4'`) leave it in. `ui.words.one`/`other` and `ui.characters.one`/`other` are the singular and the plural; the editor uses the singular for exactly one.
3. In `src/labels.ts` import it, export it, and add it to `LANGUAGES` (`xx: LABELS_XX`); add it to the export list in `src/index.ts`.
4. In `test/i18n.test.ts` add it to the list in `describe.each` (`['it', LABELS_IT]`) and to the list of languages in the first test.
5. `npm test`: the test checks that your file has a text for every key of the English reference, no key that English does not have, no empty text, and the same placeholders. It also fails when a new button or text is added to the editor without an English text, so the reference stays complete.
6. Add the language to the list above.

To add a language to your own application without changing the package, pass its texts as `labels` (a complete set of keys, as in `LABELS_EN`), or register it for every editor: `LANGUAGES.it = LABELS_IT` before an editor is made, after which `language: 'it'` and the browser detection find it.

## Keyboard

`Mod` is Ctrl on Windows/Linux and Cmd on macOS. Browsers already give Mod+B, I, U, Z and Y.

| Shortcut | Action |
| --- | --- |
| `Mod+K` | Link (opens the link box, prefilled when the caret is in a link) |
| `Mod+E` | Inline code (again to remove) |
| `Mod+F` / `Mod+H` | Find / find and replace |
| `Alt+Shift+Up` / `Alt+Shift+Down` | Move the block with the caret up / down |
| `Alt+Shift+M` | The menu of the block with the caret |
| `Mod+Shift+X` | Strikethrough |
| `Mod+\` | Clear all formatting |
| `Mod+.` / `Mod+,` | Superscript / subscript |
| `Mod+Shift+7` / `Mod+Shift+8` / `Mod+Shift+9` | Numbered / bullet / task list |
| `Mod+Enter` | Check or uncheck the task with the caret |
| `Shift+Enter` | A line break inside the block (`<br>`), where `Enter` starts a new one; the same in every browser, in a list item, a heading, a quote, a callout and a table cell (in a code block it is a new line) |
| `Mod+Alt+1` to `6` | Heading 1 to 6 |
| `Mod+Alt+C` | Code block |
| `Ctrl/Cmd+click` on a link | Open the link in a new tab (a plain click only puts the caret in it) |
| `Tab` / `Shift+Tab` in a list | Indent / outdent the item (nested lists) |
| `Tab` / `Shift+Tab` in a table | Next / previous cell (Tab in the last cell adds a row) |
| `Tab` in a code block | Insert two spaces |
| `Enter` on an empty last line of a code block | Leave the block (`Shift+Enter` always adds a line) |

**Markdown shortcuts** at the start of a line (switch off with `markdownShortcuts: false`):
`# ` `## ` `### ` heading · `- ` `* ` `+ ` bullet list · `1. ` numbered list · `> ` quote · ` ``` ` + Enter code block · `---` + Enter horizontal line.

Enter, Tab and Space are left alone while an input method (Chinese, Japanese, Korean...) is composing text.

## Links

While the caret is in a link, a small popover hangs on the link (above it; beside it when the link is on the first line, below it when there is no room at the sides) and shows its address with **Open link** (new tab), **Edit** (opens the link box with the address filled in) and **Remove link**. The link box (Link button, **Edit** or the shortcut) opens in the same place, on the link or at the caret, instead of under the toolbar.
Ctrl/Cmd+click opens a link directly, and in a read-only editor a plain click does. Links open with `noopener,noreferrer`, so the new page can't reach back into yours,
and only `http(s):`, `mailto:`, `tel:` and site paths are opened (never `javascript:`; `#anchors` aren't opened either). The texts can be changed with the `labels` option
(`ui.openLink`, `ui.editLink`, `ui.removeLink`).

**The link box** has the text of the link, its address and where it opens:

- **Text to show** is filled in with the selected text, or the text of the link being edited. Leave it as it is and the text keeps its formatting (a bold word stays bold); type another and that replaces it. With nothing selected the text becomes the link; left empty, the address is the text.
- **Open in**: *Same tab* (no `target`) or *New tab* (`target="_blank"`, always with `rel="noopener noreferrer"`). A link with another target (say `_top`) keeps it, and the box shows it.
- Enter in either field applies; **Remove link** takes the link away.

From code: `editor.setLink(url, { text, target })` does the same at the selection, or on the link the caret is in. `text` and `target` are optional: left out, a link keeps what it has. An empty `url` removes the link, and an address that is not safe throws. `exec('link', url)` still changes only the address. Both are one step for undo. The texts of the box: `ui.linkText`, `ui.linkAddress`, `ui.linkTarget`, `ui.linkSameTab` and `ui.linkNewTab`.

## Accessibility

The editing area is a labelled `textbox` and the toolbar a labelled `toolbar` (one tab stop; Left/Right/Home/End move between
its buttons, Escape returns to the text). Pickers announce themselves (`aria-haspopup`, `aria-expanded`), open with Enter/Space,
can be navigated with the arrow keys (colour swatches, table size), and close with Escape, which returns the focus to their button.
Errors are announced as alerts. Touch screens get larger buttons and swatches.

## Images and video

Images and videos can be added by link, by file picker, by pasting a screenshot or by dragging a file in.
Click an image to resize it (25–100%), align it, edit its alt text or remove it.
**Where uploaded files go is up to you**: pick an adapter.

```ts
import { Aurebesh, base64Adapter, endpointAdapter, presignedAdapter } from 'aurebesh';

new Aurebesh(el, {
  media: {
    // 1. default: embedded in the HTML as base64 (max 2 MB)
    adapter: base64Adapter({ maxSize: 5 * 1024 * 1024 }),

    // 2. your own API: multipart POST, expects { url } back
    // adapter: endpointAdapter({ url: '/api/upload', headers: () => ({ Authorization: `Bearer ${token}` }) }),

    // 3. straight to a bucket (S3, R2, GCS...): your backend signs the URL
    // adapter: presignedAdapter({ getUploadUrl: async (file) => (await fetch(`/sign?name=${file.name}`)).json() }),

    // 4. anything else: a function that returns the URL
    // adapter: async (file, { kind }) => await myStorage.put(file),

    // links only: adapter: null     |     uploads only: allowUrl: false
    allowUrl: true,

    // images in pasted Word / Google Docs / web content: 'upload' (default) | 'link' | 'remove'
    pasteImages: 'upload',
  },
});
```

Video links: YouTube (embedded through `youtube-nocookie.com`) and Vimeo (with do-not-track) become embeds, a direct `.mp4`/`.webm` link becomes a `<video>`.
Only these exact embed URLs survive the sanitizer; every other `<iframe>` is removed. SVG images are not accepted.
Listen for problems with `editor.on('error', (e) => ...)`.

## Pasting from Word and Google Docs

Pasted content is cleaned before it is inserted, so it takes on the editor's own look instead of dragging along fonts and spacing.

**Kept:** bold, italic, underline, strikethrough, super/subscript, text colour, highlight, alignment, headings, lists (including Word's
"fake" lists made of indented paragraphs, with nesting and bullets vs numbers), links (Google's `google.com/url?q=` redirect is removed),
tables and images. **Dropped:** fonts, font sizes, line spacing, classes, comments, tracked changes and everything else.
Cell and paragraph shading is not carried over; only highlighting of text. The same cleaning applies to content pasted from ordinary web pages.

**Columns:** a Word section with newspaper columns arrives as a column block (see [Columns](#columns)). Word keeps the number of columns in the document's
style sheet (`@page WordSection1 { mso-columns: 2 even 35.4pt }`) rather than on the paragraphs, so it only comes along when that style sheet is
on the clipboard, which depends on what you copied: selecting the whole section (including its section break) is the most reliable.
`column-count` / `columns` in CSS or style attributes (web pages) is read as well.

**Text boxes (sidebars, pull quotes, banners):** Word floats these on the page, anchored to a paragraph, with a position in percent of the page, and in the
clipboard HTML their text sits *inside* the anchor paragraph. They are taken out of that paragraph (so a heading doesn't contain the sidebar's text) and put back as their own block:
- a **full-width** box (banner, summary) becomes a plain block;
- a **narrow** box becomes `<aside style="float: left|right; width: N%">`, on the side its position says (a sidebar at the right edge floats right);
- boxes near the **top** of the page go before the paragraph they were anchored to, **in the order of their height on the page** (a title above a company name, a sidebar under both);
  boxes further down (a pull quote 45% down the page) go **into the middle of the next run of body text**, as a box floating inside the columns with the text wrapping around it.
  In Word such a quote hangs over the gutter between two columns; text columns can't flow around something that straddles them, so after pasting the editor measures which column
  the box landed in and floats it against the gutter (right in a left column, left in a right one).
- **Floating pictures** become their own paragraph right after the paragraph they hang on (not inside its text), aligned the way Word places them (a picture over the middle is centred),
  at their size as a share of the text width. Text can't wrap tightly around them, so they are bands with text above and below.
- **Columns beside a floating box:** a Word section's columns run over the whole width of the page, and text doesn't flow through a column that a box with wrapping text covers.
  A 3-column section with a page-high sidebar a third wide therefore shows **2 columns** of text (the sidebar sits where the third would be), and the editor does the same
  (a section further down, with nothing beside it, keeps its 3). A short box, or a full-width one, leaves the columns alone.

Boxes keep their **fill** (colour and opacity, e.g. a beige sidebar at 70%) and text margin, and white text stays on a filled box (a dark banner), while elsewhere it is dropped because it would vanish.
Colours and capitals that Word keeps in its **style sheet** rather than on the text (a Heading 1 in green capitals, a Title in dark brown) are applied too.
This follows the position Word records, but a flowing document can't reproduce an absolute page position exactly: the placement is a good approximation, not a copy of the page.
Shown outside the editor, give `aside` some spacing, e.g. `aside[style*="float: right"] { margin-left: 1em } aside[style*="float: left"] { margin-right: 1em }`.
Pictures that Word floats keep their size as a share of the text width. Fonts, font sizes, borders and lines are not carried over.

**Images: all of them come along**, not just one, in their original place, and they go through the same storage setting as uploads
(`media.adapter`: base64, your API, a bucket...). While an image is being copied, a grey "Importing image…" box stands in its place, and it never
shows up in `getHTML()`. Up to three images are copied at a time.

| Source | How the images arrive | If it fails |
| --- | --- | --- |
| **Google Docs** | The HTML links to Google's image servers; each picture is downloaded (without cookies or referrer) and passed to your adapter. | The image stays a link to Google and you get a message. |
| **Word** | The HTML only points to temporary files on the author's PC (unreadable for a web page), but Word also puts the pictures in its RTF clipboard data. They are read from there and matched, in order, with the images in the HTML. | The picture is left out and you get a message. |
| **A web page** | Like Google Docs. | Like Google Docs. |
| **Already inline** (`data:`) | Left as they are. | |

`media.pasteImages` changes this: `'upload'` (default), `'link'` (keep links to the source for web images; nothing is downloaded) or `'remove'`.
Without an upload adapter (`adapter: null`) web images stay links and Word pictures are left out, as they can't be linked.

**Limits to know about**
- Word pictures need the browser to expose Word's RTF data (`text/rtf`) to the page. Where it doesn't, they are left out with a message.
- Charts, shapes and drawings that Word only has as a metafile (EMF/WMF) can't be shown by a browser and are left out.
- A web image can only be copied if its server allows downloads from other sites; otherwise it stays a link.
- The tests use clipboard samples that follow the structure Word and Google Docs are known to produce, but they are reconstructions, not recordings: try real documents with your own setup.

**Something doesn't come across?** Look at what the program actually put on the clipboard. The easiest way: run `npm run capture`, open http://localhost:5198 and paste into the box.
Everything is saved as `captures/capture-<time>.json` (HTML, RTF, text and the list of types; the folder is git-ignored). Or paste this in the browser console, then paste your content into the page:

```js
document.addEventListener('paste', (e) => {
  console.log('HTML:', e.clipboardData.getData('text/html'));
  console.log('RTF:', e.clipboardData.getData('text/rtf').slice(0, 2000));
  console.log('types:', [...e.clipboardData.types]);
}, { once: true, capture: true });
```

Formatting that isn't in the HTML (for example Word's column settings when you only copied a few paragraphs) can't be recovered.

## Columns

Newspaper-style columns for one or more blocks: select the paragraphs, pick 2–4 columns in the toolbar (`columns`). The text flows from one column to the next.
With only a caret, the block around it is used. Choose "One column" to remove it. The result is a `<div style="column-count: 2; column-gap: 2em">` around the blocks,
so it renders in columns wherever you show the HTML (your own sanitizer on the server must allow `column-count` and `column-gap` on a `div`; `sanitize()` does).
Column blocks can't be nested. Making or removing columns is not a step in the browser's undo history (the editor changes the document directly).

## Network access

The editor sends nothing by itself: no telemetry, no analytics, no requests to load fonts or scripts. A tool such as Socket reports `fetch` in the package; these are the only three places, and each one is started by something you set up or by the person typing:

| What | When |
| --- | --- |
| `endpointAdapter` | The browser uploads a picture or video to the URL **you** give it, when someone inserts a file (or a pasted picture is copied to your storage). |
| `presignedAdapter` | The browser sends the file with a `PUT` to the upload URL that **your** `getUploadUrl` returns. |
| Pictures in a Word export | `toDocx()` (the *Word* item of the export list) fetches a picture that is in the text as an address, without cookies and without a referrer, to put it in the file; one that is in the HTML itself (a `data:` address) is not fetched. It happens when someone exports, and `images: false` (or a function that gives the bytes) turns it off. |
| Pasted pictures | With `pasteImages: 'upload'` (the default): a picture that is pasted as a link (from Word, Google Docs or a web page) is downloaded, without cookies and without a referrer, to hand it to the media adapter. Without an adapter of your own that is the built-in one, which embeds the picture as base64. If the host does not allow it, the picture stays a link. With `pasteImages: 'link'` or `'remove'` nothing is downloaded. |

What else loads comes from the content: an `<img>` or `<video>` shows its source when it is in the text, and a YouTube (`youtube-nocookie.com`) or Vimeo (`dnt=1`) video is an `<iframe>` that loads when it is inserted. Nothing else is fetched, and `new Aurebesh(el)` on its own makes no request.

## Security: sanitize on the server too

Aurebesh sanitizes HTML in the browser (everything you set, paste or drop goes through an allow-list: no scripts,
event handlers or `javascript:` links; `<iframe>` only for YouTube/Vimeo embeds; images and video only from http(s),
site-relative or base64 sources). **That protects the editing session, not your database.** Anyone can skip the browser
and send arbitrary HTML to your API, and `getHTML()` returns the live editor content as is.

So: **never trust the HTML you receive.** Sanitize it again on the server before you store or render it.
`sanitize()` is exported for that; it needs a DOM, so on Node give it jsdom's globals:

```ts
import { JSDOM } from 'jsdom';
import { sanitize } from 'aurebesh';

const { window } = new JSDOM('');
globalThis.DOMParser = window.DOMParser;
globalThis.Node = window.Node;

const safeHtml = sanitize(untrustedHtml);
```

You can also use another server-side sanitizer (DOMPurify with jsdom, `sanitize-html`) with a similar allow-list.
Render the stored HTML only after sanitizing, and keep a Content-Security-Policy as a second line of defence.

## Parts without the editor

Some parts of the package are also worth having without the editor: converting a Word document, handling the tracked changes of a text on a server, or the texts of one language. Each has an entry of its own that loads only that part (and what it needs), also as CommonJS:

| Import | What it has | Size (minified, gzip) |
| --- | --- | --- |
| `aurebesh` | everything: the editor, the element, all the options | 404 KB, 122 KB |
| `aurebesh/docx` | `toDocx`, `toDocxBytes`, `fromDocx`, `zip`, `unzipAll` | 69 KB, 25 KB |
| `aurebesh/suggestions` | `suggestionsIn`, `acceptIn`, `rejectIn`, `finalHtml`, `finalNode`, `suggestionCss` | 25 KB, 8 KB |
| `aurebesh/comments` | `commentCss`, `cleanThreads`, `commentIdsIn`, `COMMENT_ID` | 14 KB, 5 KB |
| `aurebesh/find` | `findRanges`, `replaceRanges` | 9 KB, 3 KB |
| `aurebesh/mentions` | `mentionsIn`, `mentionCss`, `MENTION_ID` | 5 KB, 2 KB |
| `aurebesh/emoji` | `EMOJI_GROUPS`, `searchEmoji`, `withTone`, `emojiName`, `SKIN_TONES` | 35 KB, 15 KB |
| `aurebesh/locales/nl` (also `en`, `de`, `fr`, `es`) | the texts of that language, as the default export and as `LABELS_NL` | 9 KB, 3 KB |

```js
import { fromDocx, toDocx } from 'aurebesh/docx';
import LABELS_NL from 'aurebesh/locales/nl'; // new Aurebesh(el, { labels: LABELS_NL })
```

The parts need a DOM only when they work on one (`fromDocx` and the suggestions read XML and HTML with the browser's parser; on a server give them jsdom): loading any of them does not touch the DOM, so importing them on the server is safe. The size of the editor (the first row) does not change with these entries: it still has these parts in it. The package has no dependencies; only `aurebesh/element` registers something when it is loaded (`sideEffects` in `package.json` says so), so a bundler can leave out whatever of the rest is not used.

## Browser support and SSR

Modern evergreen browsers; the tests run in Chromium and WebKit (Safari's engine). Formatting uses `document.execCommand`
(still supported everywhere). Code-block colours need the CSS Custom Highlight API (Chrome/Edge 105+, Safari 17.2+,
Firefox 140+); without it code blocks simply show no colours.
Importing the package on the server (Next.js, Nuxt, Angular Universal) is safe and the React/Vue wrappers render on the server;
the editor itself only runs in the browser. `sanitize()` needs a DOM (`DOMParser`), so on a server use it with jsdom or similar.

## Thanks

- [@LukasVanHolle](https://github.com/LukasVanHolle) tested Aurebesh many times and gave feedback that made it better.

## License

[MIT](LICENSE): free to use, also commercially.

## Support

Aurebesh is made and maintained by one person in their spare time. If it saves you time or you use it in a project that earns money, you can support it through [GitHub Sponsors](https://github.com/sponsors/StefandeBakker). It is never required.

## Development

```bash
npm run demo      # build + serve the demo at http://localhost:5199/demo/
npm run build     # tsup -> dist (minified, ESM + CJS + types), then the Angular entry with ng-packagr -> dist/angular
npm test          # unit tests (Vitest)
npm run test:e2e  # real-browser tests (Playwright: Chromium, Firefox, WebKit)
npm run check:package # after a build: every export exists and loads as ESM and CommonJS without a browser
```

The first time, install the test browsers with `npx playwright install chromium firefox webkit`.

One test group (a real Word newsletter, with sidebar, pull quote, columns and a picture) needs `test/fixtures/word-newsletter.html`, a reduced real clipboard that is not
committed; those tests are skipped when it isn't there. Capture one with `npm run capture` if you want to run them.

### Releasing

Publish a GitHub release with a tag matching `package.json` (for example, `v1.0.1`).
The `publish.yml` workflow uses npm trusted publishing to stage the package, not publish it directly.
Configure the package's npm trusted publisher with owner `StefandeBakker`, repository `aurebesh`,
workflow filename `publish.yml`, and no environment. New trusted publishers allow staging by default;
direct `npm publish` requires a separate permission.

After the workflow succeeds, review and approve the package in npm's **Staged Packages** tab with 2FA,
or run `npm stage approve <stage-id>` in an authenticated maintainer session (npm 11.15.0 or newer).
Only approval makes the version public. Prerelease versions retain the `beta` tag; stable versions use `latest`.
