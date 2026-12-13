import { Page } from '@playwright/test';
// The list the page shows and ./build-ppu builds into the backend's assets
import CONSOLES from '../../frontend/src/features/ppu/games.json';

export { CONSOLES };

// Each game with its console's picture size
export const GAMES = CONSOLES.flatMap(({ width, height, games }) => games.map(game => ({ ...game, width, height })));

export function gameFrame(page: Page, title: string) {
    return page.locator(`iframe[title="${title}"]`);
}

// Scrolls to a game, playing it first if it waits for a click, and returns its frame
export async function showGame(page: Page, { title, playOnClick }: (typeof GAMES)[number]) {
    if (playOnClick) {
        await page.getByRole('button', { name: `Play ${title}`, exact: true }).click();
    }
    const frame = gameFrame(page, title);
    await frame.scrollIntoViewIfNeeded();
    return frame;
}
