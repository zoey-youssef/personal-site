import { test, expect } from '../fixtures';
import { collectErrors, colorCount } from '../pageChecks';
import { flashingSwitch, GAMES, showGame } from '../ppuGames';
import { WEBGPU_LAUNCH_OPTIONS } from './webgpu';

test.use({ launchOptions: WEBGPU_LAUNCH_OPTIONS });

// Every game draws on SwiftShader, one after another while the earlier ones keep running, which can
// take a loaded CI runner longer than the default 30 s
test('runs every game in the page', async ({ page }) => {
    test.setTimeout(90_000);
    const errors = collectErrors(page);
    await page.goto('/projects/vkPPU');

    await expect(page.getByRole('link', { name: 'View on GitHub' })).toHaveAttribute('href', 'https://github.com/zoey-youssef/vk_ppu');
    await flashingSwitch(page).check();
    for (const listed of GAMES) {
        const game = (await showGame(page, listed)).contentFrame();
        await expect(game.locator('html')).toHaveAttribute('data-zgal', 'running', { timeout: 15_000 });
        // The game's picture in the canvas, rather than a cleared one, after drawing frames without
        // errors, which the runner would show over it
        await expect.poll(() => colorCount(page, game.locator('canvas')), { timeout: 15_000 }).toBeGreaterThan(4);
        await expect(game.locator('#zgal-message')).toHaveCount(0);
        await expect(game.locator('html')).toHaveAttribute('data-zgal', 'running');
    }
    await expect(page.getByRole('alert')).toHaveCount(0);
    expect(errors).toEqual([]);
});

test('shows the whole picture on phones, shrunk if it is wider than the frame', async ({ page }) => {
    test.setTimeout(90_000);
    await page.setViewportSize({ width: 360, height: 800 });
    await page.goto('/projects/vkPPU');
    await flashingSwitch(page).check();
    for (const listed of GAMES) {
        const frame = await showGame(page, listed);
        const game = frame.contentFrame();
        await expect(game.locator('html')).toHaveAttribute('data-zgal', 'running', { timeout: 15_000 });
        const { scale, left, right } = await game.locator('canvas').evaluate(canvas => {
            const box = canvas.getBoundingClientRect();
            return {
                scale: box.width / (canvas as HTMLCanvasElement).width,
                left: box.left,
                right: document.documentElement.clientWidth - box.right,
            };
        });
        expect(left, listed.id).toBeGreaterThanOrEqual(0);
        expect(right, listed.id).toBeGreaterThanOrEqual(0);
        const frameWidth = (await frame.boundingBox())!.width;
        expect(scale, listed.id).toBeCloseTo(Math.min(1, frameWidth / listed.width), 2);
    }
});
