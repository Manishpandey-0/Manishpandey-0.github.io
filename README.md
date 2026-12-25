# Manish Pandey, portfolio

The source of [manishpandey-0.github.io](https://manishpandey-0.github.io/).

- `src/data.js` holds the words on the six main pages: projects, experience, skills and services.
- `src/app.js` holds the colours. `src/final.js` and `src/lib3.js` build the pages.
- `content/articles` and `content/work` hold the articles and case studies, in Markdown. `tone` picks the header colour (green, navy, sky, apricot or mustard) and `art` picks the drawing, by project id.
- `css/page.css` styles the articles.

After a change, run `npm install` once, then `npm run build`. Commit the built files too, because GitHub Pages serves them as they are.

A new article also needs a line in `NOTE` in `src/data.js`, so that it shows on the Work page.
