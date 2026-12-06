# Development

## Builds from the submodules

The PPU's games, ZGAL's examples, the splat viewer and the seam carver's web engines are built from submodules into git-ignored directories under `graphql-server/assets`, which the backend serves. Build them before the end-to-end tests or a local backend, and again after updating a submodule; `./bundle` (and so `./deploy`) runs every build itself. What each build makes and needs: [ZGAL and the PPU](zgal.md), [the splat viewer](splat.md) and [the seam carver](seam-carver.md#seam-carver-in-the-browser).

```
git submodule update --init --recursive
./build-ppu                 # or ./build-ppu <another ppu checkout>
./build-zgal                # or ./build-zgal <another zgal checkout>
./build-splat               # or ./build-splat <another vk_splats checkout>
./build-seamcarver
```

## Running locally

The frontend requests the backend relative to the page, since the backend serves the site in production. The Vite dev and preview servers forward those requests to the backend at `BACKEND_URL`, which defaults to `http://localhost:8080`, the port the backend listens on when run locally:

```
# Local backend and frontend dev server, in separate terminals
cd graphql-server && ./gradlew run
cd frontend && npm start

# Frontend dev server against the live backend
cd frontend && BACKEND_URL=http://zyoussef.com npm start
```

The end-to-end tests point the preview server at the test backend, so they never touch the live site.

## Content-Security-Policy

The site's only Content-Security-Policy is `frame-src 'self' https://www.youtube-nocookie.com`, a `<meta>` tag in `frontend/index.html`, so it applies wherever the page is served (Ktor, the Vite preview server in the end-to-end tests, the dev server) and needs no server header. Frames may show only the site's own pages (ZGAL's demos) and YouTube's privacy-enhanced player, which a write-up's video loads once it's clicked; nothing else is restricted. A new embed from another origin needs its origin added there; the end-to-end test "frames may come only from the site and youtube-nocookie.com" checks the policy.
