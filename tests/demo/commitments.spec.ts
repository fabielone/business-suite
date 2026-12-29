import { expect, test } from '@playwright/test';

test('a customer order keeps revisions, work, partial delivery and acceptance separate', async ({
  page,
}) => {
  const btn = (name: string) => page.getByRole('button', { name, exact: true });
  const dialog = page.getByRole('dialog');
  const width = async (n: number) => {
    await page.setViewportSize({ width: n, height: 844 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(n);
  };
  await page.goto('/?demo=1');
  await btn('Pipeline').click();
  await page
    .locator('article')
    .filter({ hasText: 'Storefront refresh' })
    .getByRole('button', { name: 'New quote' })
    .click();
  await width(390);
  await page.getByLabel('Item or service 1').fill('Facade panels');
  await page.getByLabel('Quantity').fill('3');
  await page.getByLabel('Unit price').fill('320.15');
  await btn('Add item').click();
  await page.getByLabel('Item or service 2').fill('Installation');
  await page.getByLabel('Unit price').last().fill('200');
  await page.getByLabel('Terms and delivery').fill('Delivery to the main office.');
  await btn('Save quote').click();
  await expect(page.getByRole('heading', { name: 'Quote · Revision 1' })).toBeVisible();
  await btn('Revise quote').click();
  await page.getByLabel('Terms and delivery').fill('Delivery to the warehouse.');
  await btn('Save revision').click();
  await expect(page.getByRole('heading', { name: 'Quote · Revision 2' })).toBeVisible();
  await expect(page.getByText(/Revision 1.*Superseded/)).toBeVisible();
  await width(390);
  await page.emulateMedia({ media: 'print' });
  await expect(page.locator('.op-quote-paper')).toBeVisible();
  await expect(page.locator('.op-quote-paper')).toContainText('Delivery to the warehouse.');
  await expect(page.locator('.op-quote-paper')).not.toContainText('Delivery to the main office.');
  await expect(page.locator('.operations')).toBeHidden();
  await page.emulateMedia({ media: 'screen' });
  await width(1280);
  await btn('Record acceptance').click();
  await dialog.getByLabel('Accepted by').fill('Example buyer');
  await dialog.getByLabel('Acceptance reference').fill('Signed offer #42');
  await dialog.getByRole('button', { name: 'Record acceptance' }).click();
  await btn('Create order').click();
  await dialog.getByRole('button', { name: 'Create order' }).click();
  await page.getByRole('button', { name: /Go to orders/ }).click();
  await page
    .locator('article')
    .filter({ hasText: 'Storefront refresh' })
    .getByRole('button', { name: 'Release' })
    .click();
  await dialog.getByLabel('Release because').selectOption('manager');
  await dialog.getByLabel('Reason').fill('Payment due at delivery.');
  await dialog.getByRole('button', { name: 'Save' }).click();
  const row = page.locator('tr').filter({ hasText: 'Storefront refresh' });
  await row.getByRole('button', { name: 'Details' }).click();
  await width(390);
  await btn('Record handover').first().click();
  await dialog.getByLabel('Quantity handed over').fill('2');
  await dialog.getByLabel('Handover reference').fill('Ticket #9');
  await dialog.getByRole('button', { name: 'Record handover' }).click();
  await expect(page.getByText('2 of 4 handed over · 0 accepted')).toBeVisible();
  await btn('Record acceptance').click();
  await dialog.getByLabel('Accepted by').fill('Example buyer');
  await dialog.getByLabel('Acceptance reference').fill('Signed delivery receipt #9');
  await dialog.getByRole('button', { name: 'Record acceptance' }).click();
  await expect(page.getByText('2 of 4 handed over · 2 accepted')).toBeVisible();
  await width(390);
  await width(1280);
  await expect(row).toContainText('In progress');
  await expect(row).toContainText(/1,160.45 outstanding/);
  await page.reload();
  await btn('Production').click();
  await row.getByRole('button', { name: 'Details' }).click();
  await expect(page.getByText('2 of 4 handed over · 2 accepted')).toBeVisible();
});
