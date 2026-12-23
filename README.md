<p align="center">
  <img src="docs/images/banner.webp" alt="Glimmer: a lantern-lit corridor aboard a starship" width="100%">
</p>

<p align="center">
  <b>Cozy hidden-object adventures for the browser.</b><br>
  Hand-painted rooms · free exploration · English and German · no ads · installable and offline-capable
</p>

## 🚀 Quick start

Needs [Node.js](https://nodejs.org/) 22.23.4 or newer.

```bash
git clone https://github.com/mcguenther/Glimmer.git
cd Glimmer
npm ci
npm run dev
```

Open <http://localhost:4321> and play **Merely A Small Misunderstanding**.

## 🔭 Adventure preview: Stillgrund

The next adventure, still in development:

```bash
npm run dev:p1
```

Open <http://localhost:4401>, choose **English** or **Deutsch**, then **Start fresh** (**Neu starten**).

- **Speaker examples** and **Test checkpoints** jump straight to single scenes.
- `npm run dev:reader` adds the script reader at <http://localhost:4402>.

The preview runs locally only. It is never part of the published site.

## 🌍 Deploy to GitHub Pages

Set up once:

1. **Settings → Pages → Build and deployment → Source: GitHub Actions** (not "Deploy from a branch").
2. Only if the deploy job is rejected by protection rules: **Settings → Environments → github-pages →
   Deployment branches and tags**, then allow `main`.

After that, every push to `main` is tested and published to <https://mcguenther.github.io/Glimmer/>.
To publish again by hand: **Actions → Pages → Run workflow → `main`**. GitHub preselects `dev` there;
a run on any branch but `main` is skipped.

Work lands on `dev`, so a release means merging `dev` into `main`. For an own domain, enter it under
**Settings → Pages → Custom domain** and publish again; the build picks up the address by itself.

## 🛠 Development

```bash
npm test         # engine and content checks
npm run check    # before a push: tests, build and the affected browser tests
npm run build    # static site in dist/
```

Astro, Vue 3, Tailwind CSS 4, Vitest, Playwright, PWA. All art and audio are generated offline and committed;
the game never calls an AI service.

## 📚 Docs

[Design](docs/DESIGN.md) · [Structure](docs/STRUCTURE.md) · [Story (spoilers)](docs/STORY-OVERVIEW.md) ·
[Learnings](docs/LEARNINGS.md) · [Asset tools](tools/README.md)
