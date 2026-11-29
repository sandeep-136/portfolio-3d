# Portfolio 3D

Interactive 3D portfolio of Sandeep Sagar: AI/ML and full-stack projects, skills and internships.

- Real-time 3D scene (three.js): extruded 3D background word, a ring of project screenshots you can look around and tap, scroll-driven camera path. Decorative motion (intro, drifting cursor tags, selection box) is plain CSS and JS.
- Drag (or swipe sideways on a phone) to rotate; double-click to reset; scroll to fly through.
- Falls back to a static layout if WebGL is unavailable; respects reduced-motion.
- Static site, no build step. Three.js is vendored in `vendor/` (MIT licence); the typeface JSON is from the three.js examples.

A project by Sandeep Sagar
