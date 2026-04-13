import { test, expect } from '@playwright/test';

test('login and register pages render', async ({ page }) => {
  await page.goto('/login');
  await expect(page.getByRole('heading', { name: 'Sign in to ConvoSim' })).toBeVisible();
  await expect(page.getByRole('textbox', { name: 'Email' })).toBeVisible();

  await page.goto('/register');
  await expect(page.getByRole('heading', { name: 'Create your account' })).toBeVisible();
  await expect(page.getByLabel('Name')).toBeVisible();
});
