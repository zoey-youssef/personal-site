import { readdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { test, expect } from './fixtures';
import { withoutWebGPUAdapter } from './pageChecks';

import { GAMES, showGame } from './ppuGames';

const BUILT_GAMES = resolve(__dirname, '../../graphql-server/assets/ppu');

test('the built games are the listed ones', () => {
    const built = readdirSync(BUILT_GAMES).filter(name => !name.startsWith('.'));
    expect(built.sort()).toEqual(GAMES.map(({ id }) => id).sort());
});

test('the backend serves the games as modules, with their memory dumps and screenshots', async ({ request }) => {
    for (const { id } of GAMES) {
        const page = await request.get(`/assets/ppu/${id}/${id}.zgal.html`);
        expect(page.ok()).toBe(true);
        expect(page.headers()['content-type']).toContain('text/html');
        // Browsers only run module scripts served as JavaScript
        for (const script of [`${id}.zgal.main.js`, `${id}.zgal.js`, 'zgal/index.js', 'zgal/main-browser.js']) {
            const response = await request.get(`/assets/ppu/${id}/${script}`);
            expect(response.ok(), script).toBe(true);
            expect(response.headers()['content-type'], script).toMatch(/javascript/);
        }
        // Each console has its own dumps, and an animated game more of them in a directory
        const dumps = readdirSync(resolve(BUILT_GAMES, id, 'assets'), { encoding: 'utf8', recursive: true })
            .filter(name => name.endsWith('.bin'));
        expect(dumps, id).not.toEqual([]);
        for (const dump of dumps) {
            expect((await request.get(`/assets/ppu/${id}/assets/${dump}`)).ok(), `${id} ${dump}`).toBe(true);
        }
        expect((await request.get(`/assets/ppu/${id}/screenshot.png`)).headers()['content-type']).toBe('image/png');
    }
});

test('says so when a game can\'t get a WebGPU adapter', async ({ page }) => {
    test.setTimeout(90_000);
    await withoutWebGPUAdapter(page);
    await page.goto('/projects/vkPPU');

    for (const game of GAMES) {
        await showGame(page, game);
        await expect(page.getByRole('alert').filter({ hasText: `${game.title} couldn't run in this browser.` })).toBeVisible({ timeout: 15_000 });
    }
});

test('shows screenshots in browsers without WebGPU', { tag: '@firefox' }, async ({ page }) => {
    await page.addInitScript(() => {
        delete (Navigator.prototype as { gpu?: unknown }).gpu;
    });
    await page.goto('/projects/vkPPU');

    await expect(page.getByRole('alert')).toContainText('These games need a browser that supports WebGPU');
    await expect(page.locator('iframe')).toHaveCount(0);
    for (const { title, width, height } of GAMES) {
        const screenshot = page.getByAltText(title);
        await screenshot.scrollIntoViewIfNeeded();
        await expect.poll(() => screenshot.evaluate(image => {
            const { naturalWidth, naturalHeight } = image as HTMLImageElement;
            return [naturalWidth, naturalHeight];
        })).toEqual([width, height]);
    }
});
