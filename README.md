# Chee Mun Ho — portfolio

A static portfolio built with [Zola](https://www.getzola.org) (v0.22) and deployed to GitHub Pages with GitHub Actions.

## Run it locally

1. Install Zola: https://www.getzola.org/documentation/getting-started/installation/
   (Windows: `winget install getzola.zola` · macOS: `brew install zola`)
2. In this folder, run:

   ```
   zola serve
   ```

3. Open http://127.0.0.1:1111. The page reloads whenever you save a file.

## Put it on GitHub Pages

1. Create a new repository on GitHub.
   - Name it **`HoopAWolf.github.io`** to get the site at `https://hoopawolf.github.io/`.
   - Any other name (e.g. `portfolio`) works too; the site will be at `https://hoopawolf.github.io/portfolio/`.
2. Push this folder to the repo's `main` branch:

   ```
   git init
   git add .
   git commit -m "Portfolio site"
   git branch -M main
   git remote add origin https://github.com/HoopAWolf/HoopAWolf.github.io.git
   git push -u origin main
   ```

3. On GitHub, open the repo's **Settings → Pages**, and under **Build and deployment → Source** choose **GitHub Actions**.
4. Open the **Actions** tab. The "Deploy to GitHub Pages" run builds and publishes the site in about a minute. Every later push to `main` redeploys automatically.

You don't need to edit `base_url` in `config.toml`; the workflow sets it from GitHub.

## Where things live

| Path | What it is |
|---|---|
| `config.toml` | Site title, description, your email and social links |
| `content/_index.md` | Home page tagline and the About text |
| `content/projects/<name>/index.md` | One folder per project: text, metadata, screenshots |
| `templates/` | Tera HTML templates (`base`, `index`, `projects`, `project`, `404`) |
| `sass/style.scss` | All styling; colours and fonts are CSS variables at the top |
| `static/js/field.js` | The dithered flower field in the hero and on projects without screenshots |
| `.github/workflows/deploy.yml` | Build and deploy to GitHub Pages |

## Add a project

Create `content/projects/my-new-game/index.md`, and put screenshots in the same folder:

```toml
+++
title = "My New Game"
date = 2025-06-01            # controls order; only the year is shown
description = "One line that appears in the project list."

[extra]
kind = "Game jam"            # School, Game jam, Hackathon, Hobby…
stack = ["C++", "Vulkan"]
role = "Renderer, tools"     # optional

[[extra.images]]             # optional; first image is the thumbnail
src = "shot-1.jpg"
alt = "What the screenshot shows"

[[extra.links]]              # optional
label = "Play on itch.io"
url = "https://example.itch.io/my-new-game"
+++

Write the project story here in Markdown.
```

Projects without images get a generated dithered flower field instead of a thumbnail.

## Custom domain (optional)

Add a file `static/CNAME` containing your domain (e.g. `cheemunho.dev`), then set the domain under **Settings → Pages** and point your DNS at GitHub Pages.
