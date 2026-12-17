# Parlino website

The marketing page for Parlino, meant for `https://parlino.valentinorusconi.com/`. One static page in German (Swiss spelling) and English, plain HTML, CSS and JavaScript, with no build step and no dependencies. It sets no cookies, has no analytics and loads nothing from other servers; the only thing it stores is the visitor's language choice (`localStorage`, key `parlino-lang`), and only after they press DE or EN.

| Path | What it is |
| --- | --- |
| `index.html` | The page, both languages side by side (`data-l="de"` / `data-l="en"`). German is the static default for crawlers and visitors without JavaScript. |
| `assets/site.css`, `assets/site.js` | Styles and behaviour: language switch, the live first exercise, course tabs, headline fitting, entrances. |
| `assets/fonts/` | Fredoka and Nunito (latin subset) from `@fontsource-variable`, with their SIL Open Font License texts. |
| `assets/img/` | Pino illustrations copied from the app's `public/` folder. |
| `assets/shots/`, `assets/video/` | Screenshots and two short screen recordings (German and English) of the real app, version 0.2.0. |
| `assets/audio/` | Pino's first line of each course, cut byte for byte from the course's speech pack in `public/voice/`. |
| `og.png`, `favicon.png`, `apple-touch-icon.png` | Share image and icons. |

## Preview

```sh
cd site
python3 -m http.server 8080
```

Open <http://127.0.0.1:8080/>. Add `?lang=de` or `?lang=en` to force a language; otherwise the page follows the browser (German for `de*`, English for everything else). Opening `index.html` straight from the disk also works, but browsers refuse the font preload hints for local files.

## Content that mirrors the app

The live exercise and the five course line-ups repeat real course data: the first exercise of each course (phrase, answers, tip), one phrase per unit and each unit's word count. The data sits in `index.html` in the `#course-data` JSON block and in the five `.lineup` tables, between `<!--@…-->` markers. German interface text on this page uses Swiss spelling («ss», «…»), so course strings shown here were adapted from the app's `ß` and „…“. When a course changes, update those blocks by hand, and re-cut the audio clip if a first phrase changes:

```sh
node -e "const fs=require('fs');const [s,a,b]=JSON.parse(fs.readFileSync('public/voice/de-it/index.json','utf8'))['Ciao!'];fs.writeFileSync('site/assets/audio/de-it.mp3',fs.readFileSync('public/voice/de-it/'+s+'.mp3').subarray(a,b))"
```

The screenshots and clips were taken with Playwright from the production build at 390×844 (3× pixels) and 1440×900 (2×), light theme. The clips were captured with the app's CSS animations slowed to 0.2× and retimed, then encoded with ffmpeg to H.264 (`.mp4`) and VP9 (`.webm`) at 720 pixels wide.

## Deployment

The folder is served as static files by a small container behind the reverse proxy; nothing needs building. Worth setting on the proxy or the container:

- `Content-Security-Policy` as in the page's `<meta>` tag, plus `frame-ancestors 'none'`, which only works as a header. The inline language script is allowed by its hash; recompute it if you edit that script.
- Long caching for `assets/` and a short one for `index.html`; compression for HTML, CSS and JS.
- Correct types for `.webp`, `.webm`, `.mp4`, `.woff2` and `.mp3`.

## Credits

Pino and the illustrations were generated for Parlino with the AI image service Higgsfield. Voices: Piper (paola, thorsten, ljspeech, ald); sources and licences are listed in [`audio/README.md`](../audio/README.md#source-and-licensing). Fonts: Fredoka and Nunito under the SIL Open Font License (`assets/fonts/`). The page's own code follows the repository's [MIT licence](../LICENSE).
