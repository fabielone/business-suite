import { test, expect } from '@playwright/test';

test('Assistant drafts simulate without side effects and need an explicit review and activation', async ({
  page,
}) => {
  const calls: string[] = [];
  page.on('request', (request) => {
    if (request.url().includes('/automations/') || request.url().includes('api.openai.com'))
      calls.push(request.url());
  });
  await page.goto('/?demo=1');
  await page.getByLabel('Demo person').selectOption('owner');
  await page
    .getByRole('navigation', { name: 'Main navigation' })
    .getByRole('button', { name: 'Automations', exact: true })
    .click();
  const prompt = page.getByLabel('Describe an internal follow-up task in English or Spanish');
  await prompt.fill('Approve a payment after a quote is sent');
  await page.getByRole('button', { name: 'Draft rule' }).click();
  await expect(
    page.getByRole('alert').filter({ hasText: 'Describe one internal follow-up' }),
  ).toBeVisible();
  await expect(page.getByRole('button', { name: 'Review and edit' })).toHaveCount(0);
  const cards = page.locator('article.op-automation');
  const original = await cards.count();
  await page.getByRole('button', { name: 'Nuevo cliente' }).click();
  await page.getByRole('button', { name: 'Draft rule' }).click();
  await expect(page.getByText(/Welcome the new customer · Sample contact/)).toBeVisible();
  await expect(page.getByText(/A supplier was added instead/)).toBeVisible();
  await expect(cards).toHaveCount(original);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(1280);
  await page.setViewportSize({ width: 375, height: 830 });
  await page.getByRole('button', { name: 'Discard draft' }).click();
  await expect(prompt).toHaveValue('');
  await prompt.fill('Follow up 5 days after a quote is sent');
  await page.getByRole('button', { name: 'Draft rule' }).click();
  await expect(page.getByText(/Someone updated the project during the wait/)).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(375);
  await page.getByRole('button', { name: 'Review and edit' }).click();
  const editor = page.getByRole('dialog', { name: 'Add automation' });
  const toggle = editor.getByRole('switch', { name: 'Off after saving' });
  await expect(toggle).not.toBeChecked();
  await editor.getByLabel('Name *', { exact: true }).fill('Review demo quotes');
  await toggle.check();
  await editor.getByRole('button', { name: 'Save automation' }).click();
  await expect(editor).toHaveCount(0);
  await expect(cards).toHaveCount(original + 1);
  await expect(page.getByRole('switch', { name: 'Review demo quotes is on' })).toBeChecked();
  expect(calls).toEqual([]);
});
