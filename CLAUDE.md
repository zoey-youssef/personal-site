# Notes for Claude

An index; the docs hold the details.

- A merge to `master` is a deploy: CI checks every pushed commit and deploys `master` once its commits pass (a dry run on other branches). [docs/ci.md](docs/ci.md) (including the notes for editing the workflows) and [docs/deployment.md](docs/deployment.md).
- Deploys delete what the previous deploy shipped and the new one doesn't, so renaming or removing a deployed file needs no extra step; test `server-deploy` changes with `tests/deploy-test.sh`. [docs/deployment.md](docs/deployment.md).
- Tests and their prerequisites (the git-ignored builds, fixed ports, one end-to-end run at a time): [docs/testing.md](docs/testing.md); building and running locally: [docs/development.md](docs/development.md).
- Per area: [docs/zgal.md](docs/zgal.md), [docs/splat.md](docs/splat.md), [docs/seam-carver.md](docs/seam-carver.md), [docs/site-copy.md](docs/site-copy.md); `frontend/README.md` and `graphql-server/README.md`.
- Dependabot opens weekly grouped dependency PRs: [docs/ci.md](docs/ci.md#dependency-updates).
