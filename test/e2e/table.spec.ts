import { test } from '@playwright/test';
import type { Page } from '@playwright/test';
import { button, content, expect, open, undo } from './helpers';

async function insertTable(page: Page, rows: number, cols: number) {
  await content(page).click();
  await button(page, 'Table').click();
  await page.locator('.aurebesh-table-grid button').nth((rows - 1) * 8 + (cols - 1)).click();
}

const shape = (page: Page) =>
  page.evaluate(() => {
    const t = document.querySelector('.aurebesh-content table') as HTMLTableElement | null;
    return t ? Array.from(t.rows).map((r) => Array.from(r.cells).map((c) => `${c.tagName.toLowerCase()}:${c.textContent}`)) : null;
  });

test.describe('tables', () => {
  test('size picker inserts a table and Tab walks through the cells', async ({ page }) => {
    await open(page);
    await insertTable(page, 2, 3);
    await page.keyboard.type('a');
    for (const t of ['b', 'c', 'd']) {
      await page.keyboard.press('Tab');
      await page.keyboard.type(t);
    }
    expect(await shape(page)).toEqual([
      ['td:a', 'td:b', 'td:c'],
      ['td:d', 'td:', 'td:'],
    ]);
  });

  test('Tab in the last cell adds a row', async ({ page }) => {
    await open(page);
    await insertTable(page, 1, 2);
    await page.keyboard.press('Tab');
    await page.keyboard.press('Tab');
    await page.keyboard.type('new');
    expect(await shape(page)).toEqual([
      ['td:', 'td:'],
      ['td:new', 'td:'],
    ]);
  });

  test('header row can be switched on and off', async ({ page }) => {
    await open(page);
    await insertTable(page, 2, 2);
    await button(page, 'Toggle header row').click();
    expect((await shape(page))![0]).toEqual(['th:', 'th:']);
    await button(page, 'Toggle header row').click();
    expect((await shape(page))![0]).toEqual(['td:', 'td:']);
  });

  test('row and column tools', async ({ page }) => {
    await open(page);
    await insertTable(page, 2, 2);
    await button(page, 'Insert row below').click();
    await button(page, 'Insert column right').click();
    expect(await shape(page)).toHaveLength(3);
    expect((await shape(page))![0]).toHaveLength(3);
    await button(page, 'Delete row').click();
    await button(page, 'Delete column').click();
    expect(await shape(page)).toHaveLength(2);
    expect((await shape(page))![0]).toHaveLength(2);
  });

  test('adding a row can be undone with Ctrl+Z', async ({ page }) => {
    await open(page);
    await insertTable(page, 2, 2);
    await button(page, 'Insert row below').click();
    expect(await shape(page)).toHaveLength(3);
    await undo(page);
    expect(await shape(page)).toHaveLength(2);
  });

  test('deleting the table leaves an empty editor that still accepts typing', async ({ page }) => {
    await open(page);
    await insertTable(page, 2, 2);
    await button(page, 'Delete table').click();
    expect(await shape(page)).toBeNull();
    await page.keyboard.type('after');
    await expect(content(page)).toContainText('after');
  });
});

test.describe('the width of a table and of a column', () => {
  const TABLE = '<table><tbody><tr><td>a</td><td>b</td><td>c</td></tr><tr><td>d</td><td>e</td><td>f</td></tr></tbody></table><p>after</p>';
  const form = (page: Page) => page.locator('.aurebesh-width-form');
  const widthBox = (page: Page) => form(page).locator('.aurebesh-table-width');
  const unitBox = (page: Page) => form(page).locator('.aurebesh-table-unit');
  const columnBox = (page: Page) => form(page).locator('.aurebesh-column-width');
  const table = (page: Page) => content(page).locator('table');
  const widths = (page: Page) => table(page).evaluate((t) => Array.from(t.querySelectorAll('col')).map((c) => parseFloat((c as HTMLElement).style.width)));
  const openBox = async (page: Page, cell = 'b') => {
    await content(page).locator('td', { hasText: new RegExp(`^${cell}$`) }).click();
    await page.locator('.aurebesh-table-tools button[title="Table width"]').click();
    await expect(form(page)).toBeVisible();
  };

  test('the box shows the full width and equal columns, and gives the table a width in percent or px', async ({ page }) => {
    await open(page, TABLE);
    await openBox(page);
    await expect(widthBox(page)).toHaveValue('');
    await expect(unitBox(page)).toHaveValue('%');
    await expect(columnBox(page)).toHaveValue('33.3');
    await widthBox(page).fill('60');
    await widthBox(page).press('Enter');
    await expect(form(page)).toBeHidden();
    await expect(table(page)).toHaveAttribute('style', 'width: 60%;');
    expect(await widths(page)).toEqual([]); // the columns were not touched

    await openBox(page);
    await expect(widthBox(page)).toHaveValue('60');
    await widthBox(page).fill('300');
    await unitBox(page).selectOption('px');
    await form(page).getByRole('button', { name: 'Apply' }).click();
    await expect(table(page)).toHaveAttribute('style', 'width: 300px;');
    expect((await table(page).boundingBox())!.width).toBeCloseTo(300, 0);

    await openBox(page);
    await form(page).getByRole('button', { name: 'Full width' }).click();
    await expect(table(page)).not.toHaveAttribute('style', /./);
  });

  test('the column with the caret gets its width, the others share the rest in proportion', async ({ page }) => {
    await open(page, TABLE);
    await openBox(page, 'b');
    await columnBox(page).fill('50');
    await columnBox(page).press('Enter');
    expect(await widths(page)).toEqual([25, 50, 25]);
    await openBox(page, 'a');
    await expect(columnBox(page)).toHaveValue('25');
    await columnBox(page).fill('40');
    await columnBox(page).press('Enter');
    // a and c keep the proportion they had (50 : 25) in what is left
    expect(await widths(page)).toEqual([40, 40, 20]);
    await openBox(page);
    await form(page).getByRole('button', { name: 'Equal columns' }).click();
    expect(await widths(page)).toEqual([]);
  });

  test('every other column keeps at least 5%, and a table of one column has no column width', async ({ page }) => {
    await open(page, TABLE);
    await openBox(page, 'a');
    await columnBox(page).fill('99');
    await columnBox(page).press('Enter');
    expect(await widths(page)).toEqual([90, 5, 5]);

    await open(page, '<table><tbody><tr><td>only</td></tr></tbody></table>');
    await openBox(page, 'only');
    await expect(columnBox(page)).toBeDisabled();
    await expect(form(page).getByRole('button', { name: 'Equal columns' })).toBeDisabled();
  });

  test('a change is one step for undo, and the width is in the HTML', async ({ page }) => {
    await open(page, TABLE);
    await openBox(page);
    await widthBox(page).fill('70');
    await widthBox(page).press('Enter');
    expect(await page.evaluate(() => (window as any).ed.instance.getHTML())).toContain('<table style="width: 70%">');
    await undo(page);
    await expect(table(page)).not.toHaveAttribute('style', /./);
  });

  test('a narrower table sits on the left, in the middle or on the right', async ({ page }) => {
    await open(page, TABLE);
    const alignBox = form(page).locator('.aurebesh-table-align');
    // the space beside the table inside the text box (the text has more padding on the side of the block handle)
    const offsets = () =>
      table(page).evaluate((t) => {
        const c = t.closest('.aurebesh-content') as HTMLElement;
        const style = getComputedStyle(c);
        const box = c.getBoundingClientRect();
        const r = t.getBoundingClientRect();
        return { left: r.left - box.left - parseFloat(style.paddingLeft), right: box.right - parseFloat(style.paddingRight) - r.right };
      });
    await openBox(page);
    await expect(alignBox).toHaveValue('left');
    await widthBox(page).fill('50');
    await alignBox.selectOption('center');
    await form(page).getByRole('button', { name: 'Apply' }).click();
    await expect(table(page)).toHaveAttribute('style', 'width: 50%; margin-left: auto; margin-right: auto;');
    let o = await offsets();
    expect(Math.abs(o.left - o.right)).toBeLessThan(2);

    await openBox(page);
    await expect(alignBox).toHaveValue('center');
    await alignBox.selectOption('right');
    await form(page).getByRole('button', { name: 'Apply' }).click();
    await expect(table(page)).toHaveAttribute('style', 'width: 50%; margin-left: auto;');
    o = await offsets();
    expect(o.right).toBeLessThan(o.left);

    await page.evaluate(() => (window as any).ed.instance.exec('tableAlign', 'left'));
    await expect(table(page)).toHaveAttribute('style', 'width: 50%;');
  });

  test('moving a table is one step for undo', async ({ page }) => {
    await open(page, TABLE.replace('<table>', '<table style="width: 50%">'));
    await openBox(page);
    await form(page).locator('.aurebesh-table-align').selectOption('center');
    await form(page).getByRole('button', { name: 'Apply' }).click();
    await expect(table(page)).toHaveAttribute('style', 'width: 50%; margin-left: auto; margin-right: auto;');
    await undo(page);
    await expect(table(page)).toHaveAttribute('style', /^width: 50%;?$/);
  });

  test('from code: exec("tableWidth") and exec("colWidth")', async ({ page }) => {
    await open(page, TABLE);
    await content(page).locator('td', { hasText: /^c$/ }).click();
    await page.evaluate(() => (window as any).ed.instance.exec('tableWidth', '480px'));
    await expect(table(page)).toHaveAttribute('style', 'width: 480px;');
    await page.evaluate(() => (window as any).ed.instance.exec('colWidth', '20'));
    expect(await widths(page)).toEqual([40, 40, 20]);
    await expect(page.evaluate(() => (window as any).ed.instance.exec('tableWidth', 'wide'))).rejects.toThrow(/not a table width/);
  });
});
