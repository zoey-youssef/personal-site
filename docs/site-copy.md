# Site copy

## Project cards

The project cards' copy lives in `graphql-server/resources/content/projects.yaml`, one entry per project keyed by its id: `title` (the card's heading), `description` (its one-line summary) and `thumbnail` (its image, a root-relative URL such as `/assets/projectThumbnail/zgal.webp`). The projects themselves are the `ProjectId` enum (`graphql-server/src/Models/ProjectInfo/ProjectId.kt`): a constant's name is the project's public id (its URL, its GraphQL `id` and its key in the YAML), and its declaration order, category and `featured` flag set where and in which order the site lists it. Adding a project means a constant there and an entry in the YAML.

The backend reads the file from its classpath at startup and refuses to start if it is malformed, misses a project, has a key that isn't a project, repeats a key or field, has a field it doesn't know, or misses a field or leaves one blank; `ProjectCopyLoaderTest` covers each case and `SimpleProjectInfoRepositoryTest` holds the expected copy, so a copy edit updates that test too.

## Write-ups

The write-up pages (the professional projects' `/projects/broadAR` and `/projects/metaAvatars`, and `/projects/foundationDbFs`; `frontend/src/features/projectWriteup/`) show the project's card title and image (or its video) with its write-up from the backend's `projectWriteup` query.

The professional projects (category `PROFESSIONAL`), and the others listed in `ProjectWriteupLoader.WRITTEN_UP`, have a page of their own, whose copy is a write-up in `graphql-server/resources/content/writeups/<id>.yaml`, one file per project, served by the `projectWriteup(id)` query. The page's title is the card's, and so is its image unless the write-up has a video, so they aren't repeated.

A write-up has `context` (one line under the title: employer, year, role), either `imageAlt` (the card image's alt text) or `video` (shown in place of the image: `youtubeId`, the 11-character id in the video's URL, and `title`), `sections` (the body, in order: each a `text`, an optional `heading`, which is left out, not left empty, and optional `figures`), and the optional `links` and `articles`.

- Paste a section's text into its `|` block scalar, indented: blank lines separate paragraphs, and the line breaks and indentation inside a paragraph are joined into single spaces, so hard-wrapped text is fine.
- A figure, shown after its section's paragraphs, has `src` (an SVG in `graphql-server/assets/writeups/<id>/`, as the root-relative URL `/assets/writeups/<id>/<name>.svg`), `alt` (what it shows, for screen readers) and `caption`; the page draws the SVG inline, so it takes the theme and its text can be selected (see [Write-up diagrams](#write-up-diagrams) below).
- A link (a button under the body, such as the project's repository) has `title` and `url` (`https://` only).
- To add an article, add an entry to `articles` with `title`, `source` (the publisher), `url` (`https://` only), `note` (one line on what it covers) and, if known, `date` (`"YYYY-MM"` or `"YYYY-MM-DD"`, a real month and day).
- The video's poster is drawn by the page, and the player is loaded from `youtube-nocookie.com` only once it's clicked (see [Content-Security-Policy](development.md#content-security-policy)).

Quote dates, numbers and words like `yes`, `no`, `on` and `off`: YAML would read them as something other than text, and the backend refuses them unquoted (in `projects.yaml` too). Placeholder copy starts with `TODO(copy)`, so it can be found with grep.

The backend loads a file for each of those projects and refuses to start if one is missing or invalid (the rules above, plus a blank field, an empty list or list item, an empty `heading:`, a URL that isn't `https://`, a date that isn't real, a note with a line break, a malformed YouTube id or a figure `src` outside `/assets/writeups/`); `ProjectWriteupLoaderTest` covers each case and fails if the directory holds a file for any other project, and `ProjectWriteupRepositoryTest` checks the site's write-ups, including that each figure's file exists.

## Write-up diagrams

A write-up's figures are hand-written SVGs in `graphql-server/assets/writeups/<id>/`, which the page fetches and puts in the document itself (`WriteupFigure`), rather than showing them with `<img>`, so that the site's stylesheet colours them for the current theme and their text stays selectable.

They give their shapes and text these classes, which `.writeup-figure` in `frontend/src/theme/_overrides.scss` colours from the theme's palette: `wd-text` (body text), `wd-muted` (labels and column headings), `wd-mono` (monospaced, for keys and values), `wd-node` (a plain box), `wd-db` (the database), `wd-file` and `wd-dir` (a file's and a directory's keys), `wd-value` (a value), `wd-arrow` (a line) and `wd-arrowhead` (its head, a filled shape rather than a `<marker>`, whose id would clash between diagrams on one page). Each element also carries the light theme's colours as `fill` and `stroke` attributes, which the classes override on the site, so the file still reads when opened alone.

Give the `<svg>` a `viewBox` and no `width` or `height` (the page removes them and scales it to the column; under 30rem wide it scrolls sideways instead), text sizes in its units, and no scripts, event handlers or `<foreignObject>` (the page removes them). The page names the diagram to screen readers with the figure's `alt` and drops the file's `<title>`.
