# Zoey's Personal Site

The code behind [zyoussef.com](https://zyoussef.com): a Kotlin/Ktor GraphQL backend (`graphql-server/`, which also serves the site) and a React frontend (`frontend/`), with Playwright end-to-end tests (`e2e/`). Some project pages run programs built from submodules in the browser: the Vulkan Retro PPU's games, ZGAL's examples, a Gaussian splatting viewer and a seam carver.

- [Development](docs/development.md): building the submodules' programs, running the site locally, the Content-Security-Policy
- [Testing](docs/testing.md): every test suite, and the end-to-end tests' prerequisites and browsers
- [The PPU's and ZGAL's pages](docs/zgal.md) and [the splat viewer](docs/splat.md): their builds and pages
- [The seam carver](docs/seam-carver.md): its goldens, Rust engine, browser builds and page
- [Site copy](docs/site-copy.md): the project cards, write-ups and write-up diagrams
- [CI and dependency updates](docs/ci.md)
- [Deployment](docs/deployment.md): the bundle, the server and continuous deployment
- [`frontend/README.md`](frontend/README.md) and [`graphql-server/README.md`](graphql-server/README.md): the frontend's and the backend's own notes
