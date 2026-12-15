# Portfolio 3D

The site that lists every project on my profile: an interactive 3D scene built with three.js, a ring of project cards you can look around and tap, filters by track, a page per project, a small "Ask Sandeep" search over the site's own content, and a digit canvas.

Live: https://portfolio-3d-pyzb.onrender.com/

## What is in it

- **3D scene** (`main.js`): an extruded background word, a ring of project screenshots, a scroll-driven camera path, and a static layout fallback when WebGL is unavailable. Decorative motion (intro, drifting cursor tags, selection box) is plain CSS and JS.
- **Projects** (`projects.js`): one array holds every card: id, track, name, description, tech, longer notes, and links. Adding a project means adding one entry here plus a 960x600 preview in `assets/shots/`.
- **Ask Sandeep** (`ask.js`): answers questions from the page's own text, no model involved. `ask-sandeep-api` is a separate repository and optional.
- **Digit Canvas** (`digit-canvas.js`): draw a digit and a small model classifies it.

## How to run it

There is no build step and no dependencies to install.

```
python3 -m http.server 8000
# then open http://localhost:8000
```

Opening `index.html` directly from disk will not work: the page uses ES modules, which browsers only load over http.

## Deploying

The site is a static site on Render's free plan. Render does not auto-deploy from this repository: after a push, trigger a manual deploy and check the live page.

## Limits

- Static site: there is no server of its own, no database and no analytics.
- The project list is hand-maintained in `projects.js`. It is accurate as of the last commit, not generated from GitHub.
- The 3D scene needs WebGL. On a device without it you get the static layout, which lists the same projects but without the scene.
- The "Ask Sandeep" search only finds what is written on the page; it does not know anything the page does not say.
- The screenshots in `assets/shots/` are captures of the live projects at one point in time, so they age.

A project by Sandeep Sagar
