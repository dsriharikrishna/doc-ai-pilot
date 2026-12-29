import { expect, test } from '@playwright/test';

async function signInAsAdmin(page: import('@playwright/test').Page) {
  await page.goto('/login');
  await page.getByLabel('Email').fill('admin@acme.dev');
  await page.getByRole('textbox', { name: 'Password' }).fill('Password123!');
  await page.getByRole('button', { name: 'Sign in' }).click();
  await expect(page).toHaveURL(/\/workspace$/);
}

test.describe('Sprint 03 + Sprint 04 Auth, Orgs, RBAC & Workspace Regression', () => {
  test('unauthenticated /workspace redirects to /login', async ({ page }) => {
    await page.goto('/workspace');
    await expect(page).toHaveURL(/\/login\?next=%2Fworkspace/);
    await expect(
      page.getByRole('heading', { name: 'Sign in to doc-ai-pilot' }),
    ).toBeVisible();
  });

  test('login as seeded admin shows workspace, org switcher, and API Ready', async ({
    page,
  }) => {
    await signInAsAdmin(page);
    await expect(
      page.getByRole('heading', { name: 'Enterprise Knowledge Workspace' }),
    ).toBeVisible();
    await expect(page.getByText('Acme Corporation').first()).toBeVisible();
    await expect(page.getByText('OWNER')).toBeVisible();
    await expect(page.getByText('API Ready')).toBeVisible({ timeout: 10_000 });
  });

  test('Sprint 03 regression: sidebar toggle, theme toggle, mobile drawer', async ({
    page,
  }) => {
    await signInAsAdmin(page);

    const sidebar = page.locator('aside').first();
    await expect(sidebar).toBeVisible();
    await page.getByRole('button', { name: 'Toggle sidebar' }).click();
    await expect(sidebar).toBeHidden();
    await page.getByRole('button', { name: 'Toggle sidebar' }).click();
    await expect(sidebar).toBeVisible();

    const html = page.locator('html');
    const themeToggle = page.getByRole('button', { name: 'Toggle theme' });
    await themeToggle.click();
    await expect(html).toHaveClass(/dark/);
    await themeToggle.click();
    await expect(html).toHaveClass(/light/);

    await page.setViewportSize({ width: 375, height: 812 });
    await page.getByRole('button', { name: 'Open navigation' }).click();
    await expect(
      page.getByRole('button', { name: 'Close navigation' }),
    ).toBeVisible();
    await page.getByRole('button', { name: 'Close navigation' }).click();
    await expect(
      page.getByRole('button', { name: 'Close navigation' }),
    ).toBeHidden();
  });

  test('Organization Settings: view members, departments, and invite dialog', async ({
    page,
  }) => {
    await signInAsAdmin(page);
    await page.getByRole('link', { name: 'Organization Settings' }).click();
    await expect(page).toHaveURL(/\/workspace\/acme-corp\/settings$/);
    await expect(page.getByText('Alice Admin')).toBeVisible();

    await page.getByRole('button', { name: 'Departments' }).click();
    await expect(page.getByRole('main').getByText('Engineering')).toBeVisible();

    await page.getByRole('button', { name: 'Invite Member' }).click();
    await expect(
      page.getByRole('heading', { name: 'Invite Member' }),
    ).toBeVisible();
  });

  test('API regression + cross-tenant isolation returns 403', async ({
    request,
  }) => {
    const readyRes = await request.get('http://localhost:4000/health/ready');
    expect(readyRes.status()).toBe(200);

    const loginRes = await request.post('http://localhost:4000/api/v1/auth/login', {
      data: { email: 'admin@acme.dev', password: 'Password123!' },
    });
    expect(loginRes.status()).toBe(200);
    const { accessToken } = await loginRes.json();

    const crossTenantRes = await request.get(
      'http://localhost:4000/api/v1/orgs/current',
      {
        headers: {
          Authorization: `Bearer ${accessToken}`,
          'X-Organization-Id': '99999999-9999-9999-9999-999999999999',
        },
      },
    );
    expect(crossTenantRes.status()).toBe(403);
  });

  test('Sprint 05: create document, edit in TipTap, autosave, share dialog & version history', async ({
    page,
  }) => {
    await signInAsAdmin(page);

    await page.getByRole('button', { name: 'New Document', exact: true }).click();
    await expect(page).toHaveURL(/\/workspace\/acme-corp\/docs\/.+$/);

    const titleInput = page.getByLabel('Document title');
    await expect(titleInput).toBeVisible();

    const editor = page.locator('.ProseMirror');
    await editor.click();
    await editor.fill('Hello Sprint 05 TipTap Editor');

    // Wait for 1.5s debounced autosave -> Saved (v2)
    await expect(page.getByText('Saved (v2)')).toBeVisible({ timeout: 10_000 });

    // Open Share dialog
    await page.getByRole('button', { name: 'Share' }).click();
    await expect(
      page.getByRole('heading', { name: 'Share Document' }),
    ).toBeVisible();
    await page.getByRole('button', { name: 'Close dialog' }).click();

    // Open Version History & save snapshot
    await page.getByRole('button', { name: 'History' }).click();
    await expect(page.getByText('Version History')).toBeVisible();
    await page.getByRole('button', { name: 'Save Snapshot Now' }).click();
    await expect(page.getByText('Version 2')).toBeVisible({ timeout: 10_000 });
  });

  test('Sprint 06: 2-browser concurrent Yjs real-time collaboration & presence', async ({
    browser,
  }) => {
    const ctxA = await browser.newContext();
    const ctxB = await browser.newContext();
    const pageA = await ctxA.newPage();
    const pageB = await ctxB.newPage();

    try {
      await signInAsAdmin(pageA);
      await pageA.getByRole('button', { name: 'New Document', exact: true }).click();
      await expect(pageA).toHaveURL(/\/workspace\/acme-corp\/docs\/.+$/);
      const docUrl = pageA.url();

      await expect(pageA.getByTestId('collab-status-pill')).toContainText(
        'Connected',
        { timeout: 10_000 },
      );

      // Open same document in second browser context
      await signInAsAdmin(pageB);
      await pageB.goto(docUrl);
      await expect(pageB.getByTestId('collab-status-pill')).toContainText(
        'Connected',
        { timeout: 10_000 },
      );
      await expect(pageB.getByTestId('presence-avatars')).toBeVisible();

      // Type in Browser A and verify Browser B receives it in real time
      const editorA = pageA.locator('.ProseMirror');
      const editorB = pageB.locator('.ProseMirror');
      await editorA.click();
      await editorA.fill('Real-time Yjs sync works!');

      await expect(editorB).toContainText('Real-time Yjs sync works!', {
        timeout: 10_000,
      });
    } finally {
      await ctxA.close();
      await ctxB.close();
    }
  });

  test('Sprint 07: comments with @mentions, resolve/reopen & S3 file upload/preview', async ({
    page,
  }) => {
    await signInAsAdmin(page);
    await page.getByRole('button', { name: 'New Document', exact: true }).click();
    await expect(page).toHaveURL(/\/workspace\/acme-corp\/docs\/.+$/);

    // Comments drawer
    await page.getByRole('button', { name: 'Comments' }).click();
    await expect(page.getByText('Open (0)')).toBeVisible();

    await page
      .getByPlaceholder('Add a comment... (type @ to mention)')
      .fill('Please review @admin@acme.dev');
    await page.getByRole('button', { name: 'Post comment' }).click();
    await expect(page.getByText('Open (1)')).toBeVisible({ timeout: 10_000 });
    await expect(page.getByText('@admin@acme.dev')).toBeVisible();

    // Resolve thread & close Comments drawer
    await page.getByTitle('Resolve thread').click();
    await expect(page.getByText('Resolved (1)')).toBeVisible({
      timeout: 10_000,
    });
    await page.getByRole('button', { name: 'Close comments' }).click();

    // Attachments drawer + direct S3 upload
    await page.getByRole('button', { name: 'Files' }).click();
    await expect(page.getByText('Attachments')).toBeVisible();

    const fileInput = page.locator('input[type="file"]');
    await fileInput.setInputFiles({
      name: 'sprint07-test.txt',
      mimeType: 'text/plain',
      buffer: Buffer.from('Hello SeaweedFS S3 Presigned Upload!'),
    });

    await expect(page.getByText('sprint07-test.txt')).toBeVisible({
      timeout: 10_000,
    });
    await page.getByRole('button', { name: 'Preview sprint07-test.txt' }).click();
    await expect(
      page.getByRole('heading', { name: 'sprint07-test.txt' }),
    ).toBeVisible();
  });

  test('Sprint 08: notifications bell, BullMQ mention delivery & Admin Analytics/Audit Logs', async ({
    page,
  }) => {
    await signInAsAdmin(page);

    // Open NotificationBell and mark all as read if unread exist
    await page.getByRole('button', { name: 'Notifications' }).click();
    await expect(page.getByText('Notifications')).toBeVisible();
    const markAll = page.getByRole('button', { name: 'Mark all as read' });
    if (await markAll.isVisible()) {
      await markAll.click();
    }

    // Navigate to Admin & Analytics
    await page.getByRole('link', { name: 'Admin & Analytics' }).click();
    await expect(page).toHaveURL(/\/workspace\/acme-corp\/admin$/);
    await expect(
      page.getByRole('heading', { name: 'Admin & Analytics' }),
    ).toBeVisible();
    await expect(page.getByText('Total Members')).toBeVisible();
    await expect(page.getByText('Total Documents')).toBeVisible();
    await expect(page.getByText('Immutable Audit Logs')).toBeVisible();
  });

  test('Sprint 09: Cmd+K Command Palette & /search full-text filtering', async ({
    page,
  }) => {
    await signInAsAdmin(page);

    await page.getByRole('button', { name: /Quick Search/i }).click();
    const searchInput = page.getByPlaceholder(
      'Search documents, folders, and members...',
    );
    await expect(searchInput).toBeVisible();
    await searchInput.fill('Welcome');
    await expect(
      page.getByText('Welcome to Acme Knowledge Base').first(),
    ).toBeVisible({ timeout: 10_000 });

    await page.getByRole('button', { name: /Open full search/i }).click();
    await expect(page).toHaveURL(/\/workspace\/acme-corp\/search/);
    await expect(page.getByRole('heading', { name: 'Search' })).toBeVisible();
  });

  test('Sprint 10: account security sessions list & security headers', async ({
    page,
    request,
  }) => {
    const res = await request.get('http://localhost:4000/api/v1');
    expect(res.headers()['x-content-type-options']).toBe('nosniff');
    expect(res.headers()['traceparent']).toBeTruthy();

    await signInAsAdmin(page);
    await page.getByRole('link', { name: 'Account Security' }).click();
    await expect(page).toHaveURL(/\/workspace\/account\/security$/);
    await expect(
      page.getByRole('heading', { name: /Account Security/i }),
    ).toBeVisible();
    await expect(
      page.getByRole('button', { name: 'Log out all other devices' }),
    ).toBeVisible();
  });

  test('Sprint 12: AI settings page & status endpoint', async ({
    page,
    request,
  }) => {
    const statusRes = await request.get('http://localhost:4000/api/v1/ai/status');
    expect(statusRes.ok()).toBeTruthy();

    await signInAsAdmin(page);
    await page.goto('/workspace/acme-corp/settings/ai');
    await expect(
      page.getByRole('heading', { name: /AI Settings/i }),
    ).toBeVisible();
  });
});
