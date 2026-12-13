const STORAGE_KEY = 'ppu-allow-flashing';

// Whether the visitor has chosen to run the games that flash; no, until they do.
// Storage can be unavailable (private windows, blocked site data), so failures mean "no choice".
export function storedAllowFlashing(): boolean {
	try {
		return window.localStorage.getItem(STORAGE_KEY) === 'true';
	} catch {
		return false;
	}
}

export function storeAllowFlashing(allow: boolean) {
	try {
		window.localStorage.setItem(STORAGE_KEY, String(allow));
	} catch {
		// The choice still applies for this visit
	}
}
