# Deployment

Pushing to `master` deploys the site, once CI passes (see [Continuous deployment](#continuous-deployment) below). `./deploy` does the same from a local checkout, as a manual fallback: it builds the site and deploys it to the server. It runs the two steps a deploy has, which can also run apart (e.g. building once and shipping the result later):

```
./bundle [--skip-tests] <out-dir>   # build into <out-dir>/site-bundle.zip, with a copy of its MANIFEST
./ship <bundle.zip>                 # deploy that bundle
```

## The bundle

`./bundle` builds the frontend, the PPU's games, ZGAL's examples, the splat viewer with its scene, the seam carver's web engines and the backend, and zips them with `server-restart`, `server-deploy` and `Caddyfile`, laid out as they go in the server's home directory. Of `graphql-server/assets` only the files git tracks ship, besides the PPU's, ZGAL's, the splat viewer's and the seam carver's builds (`assets/splat`, nearly all of it the scene's stream, whose size `splat-scene.json` gives), so untracked local files don't. ZGAL's build includes `source.json`, and the splat viewer's `scene.json`, which record the commit their sources were copied from; check that both say `"dirty": false` before shipping a bundle built locally. The zip's `MANIFEST` lists every file in it.

## Shipping it

`./ship` sends the zip over ssh to `server-deploy` on the server, on its stdin, as the only command it runs, so it also works with a deploy key limited to `restrict,command="~/server-deploy"` in `~/.ssh/authorized_keys`. `server-deploy` unpacks the zip into `~/.deploy/staging` and checks it before changing anything, so a broken upload leaves the site as it was. It then moves the files into place, deletes the files the previous deploy's manifest (kept in `~/.deploy/MANIFEST`) listed and this one doesn't, keeps the new manifest and runs `server-restart`. A file it can't delete is reported and the deploy carries on, failing at the end. Once the upload is in, a dropped ssh session doesn't stop it; `~/.deploy/log` holds the last deploy's messages. Deploys run one at a time under a lock taken with `flock`, which the server needs (util-linux).

Renaming or removing a file needs nothing more than the change itself: the next deploy deletes the old one from the server. That includes a path changing between file and directory: an old deploy's file or directory in the way is deleted before the install, while anything else in the way refuses the bundle. `tests/deploy-test.sh` tests `server-deploy` against temporary directories.

The server also holds files that no deploy ships but that are still in use: `resources/` (the backend's config and Sokoban levels) and the backend's logs (`callTrace.log`, `server.log`). `server-deploy` never deletes them, nor anything outside the home directory, and refuses a bundle that ships any of them or would write outside the home directory, with the server's symlinks resolved. It also refuses a bundle without `server-deploy` and `server-restart`, which deploys need. Anything else no manifest lists is left alone too, such as files earlier deploys left behind before deploys kept a manifest; those are deleted by hand.

## Server setup

`./ship` needs `server-deploy` on the server, which every deploy updates. To put it there the first time, run once from the repository root:

```
ssh ec2-user@zyoussef.com 'cat > server-deploy && chmod 755 server-deploy' < server-deploy
```

The first deploy after that keeps a manifest and deletes nothing; later ones delete by it.

The server needs Java 21 (the `java` on its `PATH`, which `server-restart` starts the backend's jar with), as the backend is built for it (see [`graphql-server/README.md`](../graphql-server/README.md)).

On the server, [Caddy](https://caddyserver.com) serves the site over https on ports 80 and 443, with a Let's Encrypt certificate it obtains and renews itself, and forwards requests to the Ktor server on `127.0.0.1:8080`. Its config is `Caddyfile`, which `server-restart` installs on every deploy. Caddy is set up once per server with:

```
ssh ec2-user@zyoussef.com 'bash -s' < server-setup-caddy
```

## Continuous deployment

CI's `deploy` job calls `.github/workflows/deploy.yml` once every commit CI checked for a push has passed its tests, for the push's tip. That is every commit the push brings, unless it brings more than 20: then only the newest 20 were tested. The workflow's header and job comments describe its jobs: Bundle (the only one that runs the commit's code, with a read-only token), Check master's tip, Ship (and the live-site checks after it) and Dry run.

- Ship runs on `master` only, in the `production` environment, which only `master` may deploy from and which holds the deploy key (`SSH_KEY`) and the server's pinned host key (`KNOWN_HOSTS`). The server limits that key to `restrict,command="~/server-deploy"`, so it can't run anything else. It keeps the manifest it shipped as the `deployed-manifest` artifact, which the dry runs on other branches compare their bundle's manifest with.
- Ship's last step checks the live site for about two minutes (`deploy.yml`'s "Check the live site" lists what it fetches). The site answers `HEAD` with 404, so checks use `GET`; `/graphql` is checked with `{ levels }` and its data, as it answers errors with 200 too and has no `__typename`.
- Without a `deployed-manifest` (before CI's first deploy, or 90 days after the last), compare the bundle's `MANIFEST` with the server's `~/.deploy/MANIFEST` by hand.

A deploy that fails leaves the run red, and a broken upload leaves the site as it was (see above). To redeploy, rerun the `Deploy / Ship` job (within the bundle artifact's 7 days), or run CI on `master` by hand (`gh workflow run ci.yml --ref master`). Run CI on `master` by hand the same way in the one case where `master`'s tip isn't deployed: a stale run that passed the tip check joins the queue in the seconds before a newer push's run does, replaces it there, and then sees the newer tip and ships nothing. (Rerunning that stale run's `Ship` skips again; rerun the tip's run or use `gh workflow run`.) When CI can't deploy, `./deploy` still does, from a checkout of `master` and with a normal login to the server; it doesn't update `deployed-manifest`, so the next dry run's comparison is with CI's last deploy.

The one-time setup, done by hand: the `production` environment with a deployment branch policy for `master` only; an ed25519 key whose public half is in the server's `~/.ssh/authorized_keys` as `restrict,command="~/server-deploy" ssh-ed25519 ... deploy@github-actions` and whose private half is the environment secret `SSH_KEY`; and `KNOWN_HOSTS`, the output of `ssh-keyscan -t ed25519 zyoussef.com` once its fingerprint is checked against a trusted connection's.

## Checking the live site

Check what the live site serves with `curl` (the index page names the live `assets/index-*.js` bundle; `GET`, not `HEAD`) or the Playwright in `e2e/node_modules` (screenshots, console errors, canvas rendering) before reaching for ssh on the server.
