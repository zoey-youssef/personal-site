import { vi } from 'vitest';

// Stands in for the (prefers-color-scheme: dark) query, whose answer a test sets and changes
export function stubColorScheme(initiallyDark: boolean) {
    let matches = initiallyDark;
    const listeners = new Set<(event: MediaQueryListEvent) => void>();
    const query = {
        get matches() { return matches; },
        media: '(prefers-color-scheme: dark)',
        addEventListener: (_: string, listener: (event: MediaQueryListEvent) => void) => listeners.add(listener),
        removeEventListener: (_: string, listener: (event: MediaQueryListEvent) => void) => listeners.delete(listener),
    };
    vi.stubGlobal('matchMedia', vi.fn(() => query));

    return {
        listenerCount: () => listeners.size,
        // Simulates the operating system switching between light and dark
        setDark(dark: boolean) {
            matches = dark;
            listeners.forEach(listener => listener({ matches: dark } as MediaQueryListEvent));
        },
    };
}
