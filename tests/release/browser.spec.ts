import { test, expect } from '@playwright/test';
import { randomUUID } from 'node:crypto';

test('signed-in workspace, customer tracking and encrypted work across account changes', async ({
  page,
  context,
  browser,
}) => {
  const button = (name: string) => page.getByRole('button', { name, exact: true });
  const email = 'owner@example.invalid';
  const passphrase = randomUUID();
  const api = '/sharedapi/v2';
  const login = async (address: string) => {
    const res = await context.request.post(api + '/auth/login', {
      data: { email: address, password: 'fictional-browser-test' },
    });
    expect(res.ok()).toBeTruthy();
  };
  await page.goto('/');
  await page.getByLabel('Email', { exact: true }).fill(email);
  await page.getByLabel('Password', { exact: true }).fill('fictional-browser-test');
  await button('Sign in').click();
  await expect(button('Production')).toBeVisible();
  const list = await (await context.request.get(api + '/workspaces')).json();
  const id = list.workspaces[0].workspace.id;
  const route = api + '/workspaces/' + id;
  const command = async (type: string, payload: Record<string, unknown>) => {
    const res = await context.request.post(route + '/commands', {
      data: { id: randomUUID(), type, workspaceId: id, payload },
    });
    expect(res.ok(), await res.text()).toBeTruthy();
    return (await res.json()).data;
  };
  const data = await command('contact.save', { name: 'Shop staff', kind: 'member' });
  const buyer = await command('contact.save', { name: 'Example Coffee', kind: 'customer' });
  const contactId = buyer.contacts.find((c: { kind: string }) => c.kind === 'customer').id;
  await command('project.save', {
    title: 'Coffee shop sign',
    notes: 'Confirm mounting height with the installation team.',
    contactId,
    assigneeId: '',
    amountMinor: 8000,
    due: '2030-05-01',
    status: 'planned',
  });
  await page.reload();
  await button('Settings').click();
  await page.getByLabel('Staff record for owner@example.invalid').selectOption(data.contacts[0].id);
  await expect
    .poll(async () => (await (await context.request.get(route)).json()).memberId)
    .toBe(data.contacts[0].id);
  await button('Production').click();
  await page.getByRole('button', { name: /Order .*Coffee shop sign/ }).click();
  if (process.env.WEZUT_CAPTURE === '1') {
    await expect(page.locator('.op-notice')).toHaveCount(0);
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.screenshot({ path: 'artifacts/order-desktop.png' });
  }
  await page.getByText('Customer tracking', { exact: true }).click();
  await button('Create tracking link').click();
  const url = await page.getByLabel('Private tracking link').inputValue();
  const guest = await browser.newPage({ viewport: { width: 375, height: 812 } });
  const requests: string[] = [];
  guest.on('request', (r) => requests.push(r.url()));
  await guest.goto(url);
  await expect(guest.getByRole('heading', { name: 'Order received' })).toBeVisible();
  await expect(guest.locator('body')).not.toContainText('Coffee shop sign');
  expect(requests.every((r) => !r.includes(url.split('.').at(-1)!))).toBeTruthy();
  expect(await guest.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(375);
  if (process.env.WEZUT_CAPTURE === '1')
    await guest.screenshot({ path: 'artifacts/tracking-phone.png', fullPage: true });
  await button('Revoke link').click();
  await expect(button('Create tracking link')).toBeVisible();
  await guest.getByRole('button', { name: 'Refresh status' }).click();
  await expect(guest.getByText(/no longer shared/)).toBeVisible();
  await guest.close();
  await button('Settings').click();
  await button('Enable or unlock offline storage').click();
  await page.getByLabel('Device passphrase').fill(passphrase);
  await button('Save').click();
  await expect(page.getByText('Encrypted offline storage is ready on this device.')).toBeVisible();
  await context.setOffline(true);
  await button('People').click();
  await button('Add contact').click();
  await page.getByRole('dialog').getByLabel('Name *', { exact: true }).fill('Pending visit');
  await button('Save').click();
  await expect(page.getByText(/1 change saved on this device/)).toBeVisible();
  await button('Sign out and lock device').click();
  await page.reload();
  await button('Use saved offline workspace').click();
  await page.getByLabel('Email', { exact: true }).fill(email);
  await page.getByLabel('Device passphrase', { exact: true }).fill(passphrase);
  await button('Unlock this device').click();
  await expect(page.getByText(/1 change saved on this device/)).toBeVisible();
  await context.setOffline(false);
  await login('second@example.invalid');
  await page
    .getByRole('button', { name: /^Device sync/ })
    .first()
    .click();
  await button('Synchronize now').click();
  await expect(page.getByText(/signed-in account changed/)).toBeVisible();
  expect((await (await context.request.get(route)).json()).data.contacts).toHaveLength(2);
  await login(email);
  await button('Synchronize now').click();
  await expect(page.getByText('Workspace is up to date.')).toBeVisible();
  const result = await (await context.request.get(route)).json();
  expect(
    result.data.contacts.filter((c: { name: string }) => c.name === 'Pending visit'),
  ).toHaveLength(1);
});
