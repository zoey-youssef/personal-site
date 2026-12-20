# The splat viewer

The splat viewer (vk_splats' `splat_view`, which draws a 3D Gaussian splatting scene as it streams in) runs on WebGPU too, with a scene trained by [vk_splats](https://github.com/zoey-youssef/vk_splats).

## `./build-splat`

`./build-splat` builds the viewer from the vk_splats submodule (`external/vk_splats`, with its own `zgal` submodule at `external/zgal`) into `graphql-server/assets/splat`, which git ignores and the backend serves as `/assets/splat/`:

- the viewer's page, scripts and runtime in `viewer/` (a page imports `viewer/splat_view.zgal.main.js` and mounts it);
- the scene in `scene/<stream's sha256>-<cameras' sha256>/` (`scene.stream` and its `cameras.bin`; the first 12 digits of each sha256), and the screenshot's URL ends in `?v=` and its own: browsers may reuse an asset for a day without asking, so a new scene gets new URLs rather than mixing with a cached old one;
- `screenshot.webp` for browsers without WebGPU;
- and `scene.json`, which tells a page what it needs so that it hard-codes none of it: the viewer's main, the screenshot, the scene's files with their paths, sizes and sha256s, their total `bytes` (a progress bar's total, whatever the response's headers say), the splat count, SH degree and stream format version, the viewer's `size`, its command line (`args`, with root-absolute paths, which ZGAL's `mount` resolves against the page's origin), the release (`tag` and `url`) and `source`, the viewer's repository and commit with a `dirty` flag decided as `./build-zgal` decides it for its `source.json` (see [zgal.md](zgal.md#the-source-listing-and-sourcejson)).

The scene isn't in git: it is a release's assets on vk_splats, which the tracked lock `splat-scene.json` names with their sizes and sha256s, along with the stream format version, the splat count and SH degree, and the view the page opens on (`camera` of `cameras.bin`, the canvas `size`, and `streamWords`, the 4-byte words the viewer reads a frame: 262,144, 1 MiB, given explicitly as splat_view's default is 4 MiB). `./build-splat` downloads each locked file once into `${SPLAT_CACHE_DIR}/<sha256>` (by default `${XDG_CACHE_HOME:-~/.cache}/personal-site/splat`), checks its size and sha256 before it enters the cache and every time after, and refuses a stream whose header (magic, format version, splats, SH degree) isn't the lock's, or a vk_splats checkout whose stream format version (`lib/splat_stream.zgal`) isn't the lock's, since a viewer refuses a stream of another version. It also puts the lock's fixture, a 2,000-splat stream and its cameras for the end-to-end tests (from the release its own `release` names, as a scene's release needn't have one), in `e2e/fixtures/splat/` (ignored by git, not shipped).

The screenshot is the last frame of a headless run under Node on the GPU with the page's command line, at the lock's camera and size, but for `--stream-words`, which is splat_view's most so that a slow GPU (lavapipe in CI) loads the scene in fewer, longer frames; the run must report the whole scene loaded: it runs 32 frames, enough on lavapipe (which has the scene in a few, as Node reads the file at its own pace, and spends about 0.3 s or more on every frame after), and again with 480 if that wasn't enough (a fast GPU can take hundreds); then `cwebp` compresses it (quality 80). Building needs what vk_splats' web build needs (Racket 8 and Node 24 with npm), `jq` and `curl`.

## The page

The splat page (`/projects/splats`, `frontend/src/features/splat/`) loads `scene.json` and mounts the viewer in a `ZgalCanvas` (see [zgal.md](zgal.md#frames-and-canvases)) with its `args`: as the page opens on a desktop, but on a touch device (a coarse primary pointer) only once the visitor presses "View in 3D (N MB)" over the screenshot, so a phone downloads the scene only when asked. A progress bar in the theme's primary colour counts the bytes the viewer's `onProgress` reports against `scene.json`'s `bytes`, from the first report until every byte has arrived (a viewer built without `onProgress` shows none). Without WebGPU, or when the viewer fails, the page shows the screenshot with an alert; once Esc has stopped the viewer, which also ends its download, a button restarts it. The dev and preview servers forward `/assets/splat` to the backend, as they do `/assets/zgal`.

## Tests

Run `./build-splat` before the end-to-end tests, which refuse to start without `assets/splat` and the fixture. `splat.spec.ts` checks the page without a WebGPU adapter (the controls, the screenshot with its alerts, the touch poster, and that none of them downloads the scene); `splatWebGPU.spec.ts` runs the viewer on SwiftShader with the fixture, streamed at a set pace by a local server that sees whether the browser stops reading: the progress bar, the drawn canvas, W moving the view, the failure alert for a stream that isn't a scene, and that leaving the page, routing away from it or stopping the viewer with Esc mid-stream ends the download. It also checks that the viewer accepts the real scene's header and starts streaming it, which is too large for SwiftShader to draw in time.

## Swapping the scene

Publish the new scene as a new release on vk_splats (a new tag rather than new assets on the old one, so older commits' locks still download what they name), then in one commit update `splat-scene.json` (the tag, each file's bytes and sha256, the splat count, SH degree, stream format version and the start view; the fixture and its `release` stay) and, if the scene needs a newer viewer (a new stream format version, say), bump `external/vk_splats` with it. `./build-splat` refuses a lock whose version the pinned viewer doesn't read, so the two can't drift apart.

The project card's thumbnail (`graphql-server/assets/projectThumbnail/splatsShelves.webp`, tracked) shows the scene too, so replace it from the new `screenshot.webp`, under a new file name (browsers may reuse the old one for a day; `projects.yaml`, `SimpleProjectInfoRepositoryTest` and `mockGraphQL.ts` name it): a 16:10 crop at 800x500, WebP at quality 80 (`-crop 1152x720+0+0` keeps the left of a 1280x720 view):

```
magick graphql-server/assets/splat/screenshot.webp -crop 1152x720+0+0 +repage -resize 800x500 thumbnail.png
cwebp -q 80 thumbnail.png -o graphql-server/assets/projectThumbnail/<name>.webp
```
