# Testing

```
# Backend unit and API tests
cd graphql-server && ./gradlew test

# Seam carver goldens: the original Java must reproduce testdata/seamcarver
graphql-server/gradlew -p seamcarver-web check

# Seam carver Rust engine: must reproduce the goldens too, natively and as WebAssembly under Node
cd seamcarver-web/flat && cargo test && ./build.sh target/web && node node-check.mjs target/web

# Seam carver web engines: builds the Java with TeaVM and checks it against the goldens under Node
./build-seamcarver

# Frontend component tests
cd frontend && npm test

# End-to-end tests: type-checks the specs (npm run typecheck; Playwright strips types without checking
# them), then starts the backend and a production build of the frontend
cd e2e && npm install && npx playwright install chromium firefox && npm test
```

The seam carver's checks are described in [seam-carver.md](seam-carver.md). `frontend/README.md` notes the traps of the component tests (jsdom's missing object URLs, module-level state shared between tests).

## End-to-end tests

The end-to-end tests need the git-ignored builds of the PPU's games, ZGAL's examples, the splat viewer and the seam carver's web engines first (`./build-ppu`, `./build-zgal`, `./build-splat`, which also fills `e2e/fixtures/splat`, and `./build-seamcarver`; see [development.md](development.md#builds-from-the-submodules)); they refuse to start without them, or with an empty directory (dotfiles aside) in their place, since about 56 ppu, splat and zgal specs would otherwise fail in ways that look unrelated. A worktree has none of another checkout's builds, so build them there (or copy the populated directories over).

The backend and the preview server listen on fixed ports (8180 and 4173, `e2e/tests/servers.ts`), so only one end-to-end run can go at a time on a machine: a run refuses to start while either port is taken (`e2e/requireFreePort.mjs`, before each server's command) and never reuses a server already answering there, which could be another checkout's. To rerun specs quickly against servers you keep up yourself (`PORT=8180 ./gradlew run` in `graphql-server`, and `npm run build && npx vite preview --port 4173` in `frontend` with `BACKEND_URL=http://localhost:8180`), set `E2E_REUSE_SERVERS=1`: the run then skips the port check and uses what answers there. CI ignores it.

To run one spec, name its file (`npx playwright test tests/seamCarver.spec.ts`): Playwright matches a filter against the whole path, ignoring case, so `seamCarver` alone matches every spec in a checkout whose path contains "seamcarver".

Playwright won't `.check()` or click an input that its label is stretched over (the theme switch, the custom-styled switches): it waits, reporting that the `<label>` intercepts pointer events, until the test times out. Click the label instead, as visitors do (`label[for="theme-toggle"]` in `theme.spec.ts`).

### Browsers

The end-to-end tests run in two Playwright projects, headless Chromium and headless Firefox (`npm test -- --project=firefox` runs one). Every test runs in Chromium. Firefox runs only the tests tagged `@firefox` (`test(title, { tag: '@firefox' }, ...)`, picked by the project's `grep`), so time goes to what can differ between the two browsers. Tag a test when it exercises behaviour Firefox implements differently: layout and CSS across widths, color schemes and fonts, keyboard, focus and pointer input, file inputs and uploads, or a page's fallback in a browser without WebGPU (`navigator.gpu` deleted). Leave it untagged when it only calls the backend (`{ request }`), checks only the app's own logic (such as a stubbed missing adapter, `withoutWebGPUAdapter` in `e2e/tests/pageChecks.ts`), or lists projects and links. A command-line `--grep` combines with the tag (both must match), so `--project=firefox --grep <title>` finds only tagged tests.

The specs that draw with WebGPU or WebGL live in `e2e/tests/gpu/` and stay untagged: they run on Chromium's SwiftShader (see `e2e/tests/gpu/webgpu.ts`), as headless Firefox has no WebGPU adapter (on Linux it has no `navigator.gpu` at all, on macOS it has one that gives no adapter). A new spec goes in `e2e/tests/gpu/` only if it needs a GPU to draw; tests of what a page does without WebGPU, or without an adapter, stay outside it. A test that needs the page to behave as it does where WebGPU exists, such as showing a frame in place of a screenshot, applies `withoutWebGPUAdapter` too, as Firefox's own WebGPU differs by platform.
