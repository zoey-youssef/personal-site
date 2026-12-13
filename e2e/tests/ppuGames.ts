import { Page } from '@playwright/test';
// The list the page shows and ./build-ppu builds into the backend's assets
import CONSOLES from '../../frontend/src/features/ppu/games.json';

export { CONSOLES };

// Each game with its console's picture size
export const GAMES = CONSOLES.flatMap(({ width, height, games }) => games.map(game => ({ ...game, width, height })));

export function gameFrame(page: Page, title: string) {
    return page.locator(`iframe[title="${title}"]`);
}

// The switch that lets the games that flash run; it's off until the visitor turns it on
export function flashingSwitch(page: Page) {
    return page.getByRole('switch', { name: 'Show scenes with rapid flashing' });
}

// Scrolls to a game and returns its frame
export async function showGame(page: Page, { title }: (typeof GAMES)[number]) {
    const frame = gameFrame(page, title);
    await frame.scrollIntoViewIfNeeded();
    return frame;
}
