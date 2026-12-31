# omarihabshehab.github.io

My website: https://omarihabshehab.github.io

The project list is read from GitHub each time the page opens, so a new public repository appears without any change here. The name, description, language, topics and website of the repository are used.

| To do this | Do this on GitHub |
|---|---|
| Show a new project on the site | Make the repository public and give it a description |
| Add it to the CV as well | Add the topic `cv` to the repository |
| Keep a repository off the site | Add the topic `hide` |
| Give a project a picture or better text | Add it to `KNOWN` in `js/data.js`, and its picture to `img/` |

The CV page makes the PDF and the Word file in the browser from the same data. It stays on one page: if there are too many projects, the last ones are left out. Open `cv.html#edit` to choose projects and their order for one job, or to change or clear the phone number in that browser. The public number is `phone` in `js/data.js`.

Each project has a short animation in `js/scenes.js`. `scene` in `js/data.js` picks it and `see` is the sentence under it. A new repository gets a circuit drawn from its name until it has its own.

A team project in a teammate's account is written by hand in `SHARED` in `js/data.js`, because GitHub does not list it with mine.

Five cards use the projects themselves. `js/real.js` runs the Ghost Shift game, whose code is copied in `js/ghost-shift/`, and plays the motor recordings in `js/motor-data.js` over the bench photo. `js/lifi.js` draws the light link over photos of the two boards, with the waveforms in `js/lifi-data.js`. `js/khatwa.js` plays recordings and model answers from the Khatwa project, kept in `js/khatwa-data.js`. `js/lab.js` is the drawing and formula tool of the transforms card, and `js/transforms.js` holds its mathematics.
