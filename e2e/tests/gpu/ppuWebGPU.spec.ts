import { test, expect } from '../fixtures';
import { collectErrors, colorCount } from '../pageChecks';
import { flashingSwitch, GAMES, showGame } from '../ppuGames';
import { WEBGPU_LAUNCH_OPTIONS } from './webgpu';

test.use({ launchOptions: WEBGPU_LAUNCH_OPTIONS });

// Every game draws on SwiftShader, one after another while the earlier ones keep running, which can
// take a loaded CI runner longer than the default 30 s
test('runs every game in the page', async ({ page }) => {
    test.setTimeout(120_000);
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
    test.setTimeout(120_000);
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

// The frame that each game's still is, captured by ZGAL's headless run in the page and compared with
// the still, which ./build-ppu copies from the PPU's approved screenshots
test('draws each game\'s frame 60 exactly as the PPU\'s approved one', async ({ page }) => {
    test.setTimeout(120_000);
    // Any page of the site can import the games' modules; this one runs no games of its own meanwhile
    await page.goto('/');
    for (const { id, width, height } of GAMES) {
        const { size, different } = await page.evaluate(async ({ main, still }) => {
            const { runHeadless } = await import(main);
            const captures: { frame: number | null, size: [number, number], rgba: Uint8Array }[] = [];
            const messages: string[] = [];
            const end = await runHeadless({
                args: ['--capture-frames', '60', '--capture', 'frames'],
                onCapture: (capture: typeof captures[number]) => captures.push(capture),
                onMessage: (text: string) => messages.push(text),
            }).done;
            if (end !== 'stopped' || captures.length !== 1 || captures[0].frame !== 60) {
                throw new Error(`${main} ${end} with ${captures.length} captures: ${messages.join('; ')}`);
            }
            const [{ size, rgba }] = captures;
            const image = await createImageBitmap(await (await fetch(still)).blob());
            const context = new OffscreenCanvas(image.width, image.height).getContext('2d')!;
            context.drawImage(image, 0, 0);
            const approved = context.getImageData(0, 0, image.width, image.height).data;
            let different = Math.abs(approved.length - rgba.length) / 4;
            for (let i = 0; i < approved.length; i += 4) {
                if ([0, 1, 2, 3].some(channel => approved[i + channel] !== rgba[i + channel])) {
                    different++;
                }
            }
            return { size, different };
        }, { main: `/assets/ppu/${id}/${id}.zgal.main.js`, still: `/assets/ppu/${id}/screenshot.png` });
        expect(size, id).toEqual([width, height]);
        expect(different, `${id}'s pixels that differ`).toBe(0);
    }
});
