import { Page } from '@playwright/test';
// The list the page shows and ./build-ppu builds into the backend's assets
import CONSOLES from '../../frontend/src/features/ppu/games.json';

// Each game's id and its frame's title
export const GAMES = CONSOLES.flatMap(({ games }) => games.map(({ id, title }) => [id, title]));

export function gameFrame(page: Page, title: string) {
    return page.locator(`iframe[title="${title}"]`);
}
