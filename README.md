# DEVV — Cinematic Portfolio

A minimal, responsive filmmaker portfolio for **DEVV RAVAL**. It uses only HTML, CSS, and vanilla JavaScript, and is designed to run on GitHub Pages.

## Add your original work

The site ships with an empty portfolio on purpose: no stock, sample, or replacement media is included.

1. In this repository on GitHub, choose **Add file → Upload files** and upload your original image and video files into the `assets/` folder. You can also use direct image/MP4 links or YouTube URLs. Keep filenames simple and avoid spaces.
2. Open the published site’s `manage.html` page and choose **Import portfolio.json**. Add the opening image first, then add each video in the order you want it to appear. Use **Move up** and **Move down** to reorder items; titles and descriptions are optional.
3. Choose **Download portfolio.json** in the manager. On GitHub, upload that downloaded file to the repository root and confirm replacing the existing `portfolio.json`.
4. Reload the website. It displays the first image followed by each video as edge-to-edge, full-viewport sections.

The manager only prepares the manifest; it does not upload media to GitHub. Put the media files in `assets/` first, or use media URLs that are publicly accessible. For a repository file, use a relative path such as `assets/my-film.mp4`.

### Manifest format

The manager edits the plain `portfolio.json` file. It can also be edited directly if preferred:

```json
[
  {
    "type": "image",
    "src": "assets/opening-frame.jpg",
    "title": "",
    "description": ""
  },
  {
    "type": "video",
    "src": "assets/film.mp4",
    "title": "Optional film title",
    "description": "Optional description"
  }
]
```

Keep exactly one image as the first item, followed by any number of videos. Video sources may be direct MP4 URLs/paths or YouTube watch, share, or embed URLs. The website ignores any later image entries, unsupported video URLs, and malformed project entries rather than presenting them as portfolio sections.

## Preview locally

The portfolio fetches `portfolio.json`, so use a local web server rather than opening `index.html` directly. From this folder, run:

```sh
python3 -m http.server 8000
```

Then open `http://localhost:8000`. Stop the server with `Ctrl+C`.

## Publish with GitHub Pages

The included GitHub Actions workflow deploys the site from the `main` branch. In the repository, open **Settings → Pages**, set the source to **GitHub Actions**, and push to `main`. GitHub will publish the site and show its URL in the Pages settings.

## Details

- Muted autoplay, looping, and viewport-aware play/pause for MP4 and YouTube videos.
- Native Intersection Observer playback; videos pause when out of view and resume when visible again.
- Responsive black canvas with media contained at its original aspect ratio.
- No build step, framework, paid service, or external runtime dependency.
- Search metadata and a useful no-media state until original assets are added.
