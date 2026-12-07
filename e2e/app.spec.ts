import { expect, test } from '@playwright/test';

test('shows the four TableTrack tabs', async ({ page }) => {
  await page.goto('/');

  await expect(page).toHaveURL(/\/tabs\/party$/);
  await expect(page.getByRole('heading', { name: 'Noch keine Gruppe' })).toBeVisible();

  for (const label of ['Gruppe', 'Charakter', 'Inventar', 'Würfel']) {
    await expect(page.locator('ion-tab-button', { hasText: label })).toBeVisible();
  }
});

test('switches tabs and opens the settings sheet', async ({ page }) => {
  await page.goto('/tabs/party');

  await page.locator('ion-tab-button[tab="dice"]').click();
  await expect(page).toHaveURL(/\/tabs\/dice$/);
  await expect(page.getByRole('heading', { name: 'Bereit zum Würfeln' })).toBeVisible();

  await page.locator('ion-button.open-settings:visible').click();
  await expect(page.locator('ion-modal').getByText('Einstellungen', { exact: true })).toBeVisible();
});
