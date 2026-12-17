import { readdirSync } from 'node:fs';
import { resolve } from 'node:path';
import type { Page } from '@playwright/test';
import { test, expect } from './fixtures';
import { withoutWebGPUAdapter } from './pageChecks';

import { CONSOLES, flashingSwitch, gameFrame, GAMES, showGame } from './ppuGames';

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
    test.setTimeout(120_000);
    await withoutWebGPUAdapter(page);
    await page.goto('/projects/vkPPU');
    await flashingSwitch(page).check();

    for (const game of GAMES) {
        await showGame(page, game);
        await expect(page.getByRole('alert').filter({ hasText: `${game.title} couldn't run in this browser.` })).toBeVisible({ timeout: 15_000 });
    }
});

test('loads the games that flash only once they are turned on, and remembers the choice', async ({ page }) => {
    // The games' frames load without running, which the switch doesn't depend on
    await withoutWebGPUAdapter(page);
    const flashing = GAMES.filter(game => game.flashes);
    const requested: string[] = [];
    page.on('request', request => requested.push(new URL(request.url()).pathname));
    const loaded = () => flashing.filter(({ id }) => requested.includes(`/assets/ppu/${id}/${id}.zgal.html`));
    await page.goto('/projects/vkPPU');

    await expect(flashingSwitch(page)).not.toBeChecked();
    // Scrolled past, as the frames load lazily
    for (const game of GAMES) {
        if (game.flashes) {
            await page.getByAltText(game.title).scrollIntoViewIfNeeded();
            await expect(gameFrame(page, game.title)).toHaveCount(0);
        } else {
            await showGame(page, game);
            await expect(page.getByRole('alert').filter({ hasText: game.title })).toBeVisible({ timeout: 15_000 });
        }
    }
    await expect(page.getByText('Hidden: flashes rapidly')).toHaveCount(flashing.length);
    expect(loaded()).toEqual([]);

    await flashingSwitch(page).check();
    await expect(page.getByText('Hidden: flashes rapidly')).toHaveCount(0);
    for (const game of flashing) {
        await showGame(page, game);
    }
    await expect.poll(loaded).toEqual(flashing);

    await page.reload();
    await expect(flashingSwitch(page)).toBeChecked();
    await expect(page.locator('iframe')).toHaveCount(GAMES.length);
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

// The games' boxes, by title, in a window of this width. The stills fill the same boxes as the frames.
async function gameBoxes(page: Page, width: number) {
    await page.setViewportSize({ width, height: 900 });
    const boxes = new Map<string, { left: number, right: number, top: number, width: number }>();
    for (const { title } of GAMES) {
        const { x, y, width: boxWidth } = (await page.getByAltText(title).boundingBox())!;
        boxes.set(title, { left: x, right: x + boxWidth, top: y, width: boxWidth });
    }
    return boxes;
}

test('lays each console\'s games out in centred rows, at twice their size', { tag: '@firefox' }, async ({ page }) => {
    await page.addInitScript(() => {
        delete (Navigator.prototype as { gpu?: unknown }).gpu;
    });
    await page.goto('/projects/vkPPU');
    await expect(page.getByAltText(GAMES[0].title)).toBeVisible();

    // The most games of each width that fit in a row: 2 x 320 and 2 x 256 pixels, and the gaps
    for (const { width, perRow } of [
        { width: 1000, perRow: { 320: 1, 256: 1 } },
        { width: 1280, perRow: { 320: 1, 256: 2 } },
        { width: 1440, perRow: { 320: 2, 256: 2 } },
        { width: 1680, perRow: { 320: 2, 256: 3 } },
    ]) {
        const boxes = await gameBoxes(page, width);
        const center = await page.evaluate(() => document.documentElement.clientWidth / 2);
        for (const { console: name, width: picture, games } of CONSOLES) {
            const rows = new Map<number, { left: number, right: number, width: number }[]>();
            for (const { title } of games) {
                const box = boxes.get(title)!;
                expect(box.width, `${title} at ${width}`).toBeCloseTo(2 * picture, 0);
                rows.set(box.top, [...rows.get(box.top) ?? [], box]);
            }
            const most = perRow[picture as keyof typeof perRow];
            expect(Math.max(...[...rows.values()].map(row => row.length)), `${name} at ${width}`)
                .toBe(Math.min(most, games.length));
            for (const row of rows.values()) {
                expect(Math.abs((row[0].left + row.at(-1)!.right) / 2 - center), `${name} at ${width}`).toBeLessThan(1);
            }
        }
        expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBe(0);
    }
});
