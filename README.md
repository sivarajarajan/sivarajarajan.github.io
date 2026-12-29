# sivarajarajan.github.io

Personal profile site for Rajarajan S. Plain HTML, CSS and JavaScript with no build step.

## Files

- `index.html`: all page content (experience, skills, projects, education, contact)
- `styles.css`: layout, light and dark themes
- `dots.js`: animated dot field; each section picks a scene with `data-scene`
- `script.js`: theme toggle, mobile menu, active nav link
- `profile.jpg`: portrait

## Preview locally

```sh
python3 -m http.server 8000
# open http://localhost:8000
```

## Publish on GitHub Pages

1. Create a public repository named exactly `sivarajarajan.github.io` on github.com.
2. Push this folder:
   ```sh
   git add .
   git commit -m "Add profile site"
   git remote add origin https://github.com/sivarajarajan/sivarajarajan.github.io.git
   git push -u origin main
   ```
3. In the repository, open **Settings → Pages**, choose **Deploy from a branch**, branch `main`, folder `/ (root)`.
4. The site goes live at https://sivarajarajan.github.io/ within a minute or two.
