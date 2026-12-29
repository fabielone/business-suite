import { test, expect } from '@playwright/test';

test('owner previews role scope, sends a job to a team, and only its holder or lead can manage it', async ({
  page,
}) => {
  await page.goto('/?demo=1');
  const person = page.getByLabel('Demo person');
  const nav = (name: string) =>
    page
      .getByRole('navigation', { name: 'Main navigation' })
      .getByRole('button', { name, exact: true })
      .click();
  await person.selectOption('owner');
  await nav('Settings');
  const preview = page
    .locator('section.op-panel')
    .filter({ has: page.getByRole('heading', { name: 'Access preview' }) });
  await preview
    .getByRole('combobox', { name: 'Team member' })
    .selectOption({ label: 'Sam · example · Production lead' });
  const role = preview.getByRole('combobox', { name: 'Preview role' });
  await role.selectOption('lead');
  await expect(preview.getByText('Leads Production', { exact: true })).toBeVisible();
  await expect(preview.getByText('Order prices hidden')).toBeVisible();
  await role.selectOption('finance');
  await expect(preview.getByText('Can see order prices')).toBeVisible();
  await expect(preview.getByText('No team supervision')).toBeVisible();
  await page.setViewportSize({ width: 390, height: 844 });
  await preview.scrollIntoViewIfNeeded();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
  await page.setViewportSize({ width: 1280, height: 900 });
  await nav('Production');
  const job = page
    .locator('article.op-piece')
    .filter({ hasText: 'Reception signage / Installation' });
  await job.getByRole('button', { name: 'Edit job' }).click();
  const editor = page.getByRole('dialog');
  await editor.getByRole('combobox', { name: 'Team', exact: true }).selectOption('production');
  await editor.getByRole('combobox', { name: 'Team member', exact: true }).selectOption('');
  await editor.getByRole('button', { name: 'Save', exact: true }).click();
  await expect(job).toContainText('Production · Up for grabs');
  await person.selectOption('installer');
  await nav('My work');
  await page.getByRole('button', { name: 'Claim job' }).click();
  await expect(page.getByRole('button', { name: 'Claim job' })).toHaveCount(0);
  await nav('Production');
  await expect(job).toContainText('Alex · example');
  await expect(job.getByRole('button', { name: 'Give job back' })).toBeVisible();
  await expect(job.getByRole('button', { name: 'Edit job' })).toHaveCount(0);
  await person.selectOption('designer');
  await nav('Production');
  await expect(job).toHaveCount(0);
  await person.selectOption('lead');
  await nav('Production');
  await expect(job.getByRole('button', { name: 'Edit job' })).toBeVisible();
  await expect(page.getByText(/MX\$/)).toHaveCount(0);
  await job.getByRole('button', { name: 'Give job back' }).click();
  await expect(job.getByRole('button', { name: 'Claim job' })).toBeVisible();
});
