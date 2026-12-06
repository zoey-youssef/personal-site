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

## Checking commits

Builds and tests here are heavy on memory: a backend check starts Gradle with the Kotlin compiler and a JVM test run (the seam carver's and A*'s tests use a lot), a frontend check runs Vitest in jsdom, and an end-to-end run adds the backend, a Vite build and the browsers. Several at once (one per commit of a stack, say) use up a machine's RAM. CI checks every pushed commit ([ci.md](ci.md)), so locally run the suites at the top of a stack only, and only for what CI can't answer (the Mac's own GPU, a quick check before pushing). If a commit needs checking on its own, check one at a time. Light runs (a few Vitest files, one Gradle test task beside a frontend run) can share the machine.

To check a commit other than the checkout's, give it a worktree of its own (`git worktree add --detach <dir> <commit>`) and remove it afterwards. A fresh worktree needs:

- the submodules the checks use (`git -C <dir> submodule update --init seamcarver-web/SeamCarving`, or `--recursive` for the builds);
- `npm ci` in `frontend/` and `e2e/` (rolldown's native binding is per install), or `node_modules` linked from a checkout with the same lock files;
- for the end-to-end tests, the git-ignored builds and the splat fixture: `graphql-server/assets/{ppu,zgal,splat,seamcarver-web}` and `e2e/fixtures/splat`. Copy them (rsync) from another worktree on the same base, or run the build scripts there; don't trust an older checkout's builds, which can be stale.

## Traps

End-to-end tests:

- Name matching is by substring: `getByRole('heading', { name })` with a short name matches longer ones too, so pass `exact: true`.
- The navbar's theme toggle is a `role=switch`, so a page-wide `getByRole('switch')` count includes it; scope the query to the component.
- `page.emulateMedia({ colorScheme })` flips the site's theme live when no stored choice exists.
- Nav links are full page loads. To leave a page in-app (to test what unmounting does), push a route with `history.pushState` and dispatch a `popstate` event (`splatWebGPU.spec.ts`).
- Playwright and CDP don't reliably report an aborted streaming fetch: serve the stream from a local http server and watch for its `close` before `end` (`splatWebGPU.spec.ts`'s `StreamServer`).
- The splat fixture's `cameras.bin` has 25 cameras, fewer than the lock's start camera (34).
- For a temporary spec that draws, use the Chromium switches in `e2e/tests/gpu/webgpu.ts` (SwiftShader, the same on CI and a Mac). To drive the live site, run a plain Playwright script from inside `e2e/`. Real WebGPU in headless Chromium on a Mac takes `--enable-unsafe-webgpu --enable-gpu` (Metal).
- Take UI screenshots of the viewport from the top: a full-page shot after scrolling draws the sticky navbar at the scroll offset.
- There is no 404 page: the fallbacks are `*` routes, so an unrouted `/projects/<id>` renders the projects list.

Component tests (besides those in `frontend/README.md`):

- `userEvent.click` lets mocked fetches resolve before it returns, so a passing state (such as "Loading…") is gone by then; click synchronously with `act(() => el.click())` to assert it.
- A fake ZGAL mount must set `tabIndex = 0` on its canvas, as the runtime does, or focus assertions fail (`SplatPage.test.tsx`).
