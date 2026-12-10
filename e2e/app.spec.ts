import { expect, test } from '@playwright/test';

test('shows the four TableTrack tabs', async ({ page }) => {
  await page.goto('/');

  await expect(page).toHaveURL(/\/tabs\/party$/);
  await expect(page.getByRole('heading', { name: 'Noch keine Gruppe' })).toBeVisible();

  for (const label of ['Gruppe', 'Charakter', 'Inventar', 'Würfel']) {
    await expect(page.locator('ion-tab-button', { hasText: label })).toBeVisible();
  }
});

test('switches the language to English', async ({ page }) => {
  await page.goto('/tabs/party');
  await expect(page.getByText('Noch keine Gruppe')).toBeVisible();

  await page.locator('ion-button.open-settings:visible').click();
  const settings = page.locator('ion-modal:visible').last();
  await settings.locator('ion-segment-button[value="en"]').click();

  await expect(settings.locator('ion-title')).toHaveText('Settings');
  await settings.locator('ion-toolbar ion-button').click();
  await expect(page.locator('ion-tab-button[tab="party"] ion-label')).toHaveText('Party');
});

test('swipes between tabs', async ({ page }) => {
  await page.goto('/tabs/party');
  await expect(page.getByText('Noch keine Gruppe')).toBeVisible();
  await page
    .locator('#tt-splash')
    .waitFor({ state: 'detached', timeout: 8000 })
    .catch(() => {});

  await page.mouse.move(320, 300);
  await page.mouse.down();
  await page.mouse.move(80, 300, { steps: 12 });
  await page.mouse.up();
  await expect(page).toHaveURL(/\/tabs\/character$/);

  await page.mouse.move(80, 300);
  await page.mouse.down();
  await page.mouse.move(320, 300, { steps: 12 });
  await page.mouse.up();
  await expect(page).toHaveURL(/\/tabs\/party$/);
});

test('animates the tab page but not the tab bar', async ({ page }) => {
  await page.addInitScript(() => {
    const targets: string[] = [];
    (window as unknown as { __animationTargets: string[] }).__animationTargets = targets;
    const original = Element.prototype.animate;
    Element.prototype.animate = function (...args: Parameters<Element['animate']>) {
      targets.push(this.tagName);
      return original.apply(this, args);
    };
  });

  await page.goto('/tabs/party');
  await expect(page.getByText('Noch keine Gruppe')).toBeVisible();
  await page
    .locator('#tt-splash')
    .waitFor({ state: 'detached', timeout: 8000 })
    .catch(() => {});

  await page.mouse.move(320, 300);
  await page.mouse.down();
  await page.mouse.move(80, 300, { steps: 12 });
  await page.mouse.up();
  await expect(page).toHaveURL(/\/tabs\/character$/);

  await page.waitForFunction(() =>
    (window as unknown as { __animationTargets: string[] }).__animationTargets.includes('APP-CHARACTER-PAGE'),
  );
  const targets = await page.evaluate(() => (window as unknown as { __animationTargets: string[] }).__animationTargets);
  expect(targets).not.toContain('APP-TABS');
});

test('swipes between tabs with touch', async ({ page, context }) => {
  await page.goto('/tabs/party');
  await expect(page.getByText('Noch keine Gruppe')).toBeVisible();
  await page.waitForTimeout(1000);

  const client = await context.newCDPSession(page);
  await client.send('Input.dispatchTouchEvent', {
    type: 'touchStart',
    touchPoints: [{ x: 320, y: 300 }],
  });

  for (let x = 300; x >= 80; x -= 20) {
    await client.send('Input.dispatchTouchEvent', {
      type: 'touchMove',
      touchPoints: [{ x, y: 300 }],
    });
    await page.waitForTimeout(10);
  }

  await client.send('Input.dispatchTouchEvent', {
    type: 'touchEnd',
    touchPoints: [],
  });

  await expect(page).toHaveURL(/\/tabs\/character$/);
});

test('persists the light theme', async ({ page }) => {
  await page.goto('/tabs/party');
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');

  await page.locator('ion-button.open-settings:visible').click();
  const settings = page.locator('ion-modal:visible').last();
  await settings.locator('ion-toggle').first().click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');

  await settings.locator('ion-toolbar ion-button').click();
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
});

test('switches tabs and opens the settings sheet', async ({ page }) => {
  await page.goto('/tabs/party');

  await page.locator('ion-tab-button[tab="dice"]').click();
  await expect(page).toHaveURL(/\/tabs\/dice$/);
  await expect(page.locator('app-dice-page').getByText('Noch keine Gruppe')).toBeVisible();

  await page.locator('ion-button.open-settings:visible').click();
  await expect(page.locator('ion-modal').getByText('Einstellungen', { exact: true })).toBeVisible();
});

test('exposes the branded PWA manifest', async ({ page, request }) => {
  await page.goto('/tabs/party');
  await expect(page).toHaveTitle('TableTrack');

  const href = await page.locator('link[rel="manifest"]').getAttribute('href');
  expect(href).toBeTruthy();

  const response = await request.get(`/${href}`);
  expect(response.ok()).toBeTruthy();
  const manifest = await response.json();
  expect(manifest.name).toBe('TableTrack');
  expect(manifest.icons.map((icon: { sizes: string }) => icon.sizes)).toEqual(
    expect.arrayContaining(['192x192', '512x512']),
  );
});
