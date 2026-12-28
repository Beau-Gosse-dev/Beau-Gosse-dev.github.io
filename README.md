# Beau's Personal Projects

Welcome to my GitHub Pages site! This is a collection of fun projects I've developed in my spare time.

## Live Demo

You can access the live website here: [https://beau-gosse-dev.github.io/](https://beau-gosse-dev.github.io/)

## Projects

### AlarmGuard

An Android app that turns selected notifications into a looping alarm. It includes an editable YoLink leak rule, a lock-screen test and local alarm history.

[![AlarmGuard at night](projects/alarmguard/preview.svg)](https://beau-gosse-dev.github.io/projects/alarmguard/)

- [Installation and overnight test](https://beau-gosse-dev.github.io/projects/alarmguard/)
- [Download the Android APK](https://beau-gosse-dev.github.io/downloads/AlarmGuard.apk) · [SHA-256](downloads/AlarmGuard.sha256)
- [Android source, build instructions and tests](apps/alarmguard/)

### Christmas Bingo

A self-hosted party game where only the host knows which sayings and actions count. Everyone gets a shuffled card on their phone. When the host reveals a moment, matching squares open and the game checks for bingo.

[![The Christmas Bingo host view and a player's phone](projects/christmas-bingo/preview.png)](https://beau-gosse-dev.github.io/projects/christmas-bingo/)

- [Preview and setup](https://beau-gosse-dev.github.io/projects/christmas-bingo/)
- [Download Christmas Bingo](https://beau-gosse-dev.github.io/downloads/christmas-bingo.zip)
- [Python server, web app and hosting guide](apps/christmas-bingo/)

### Tim's Right of Way

A single-player family cycling game with dialogue and continuous traffic on one screen. Persuade Tim to ride with traffic while steering the family, ringing the bell, and flashing the bike light to dodge oncoming cars. Works with keyboard and phone controls, with no backend or external dependencies.

- [Play Tim's Right of Way](https://beau-gosse-dev.github.io/projects/tims-right-of-way/)
- [Editable source and controls](projects/tims-right-of-way/README.md)

### Bunny Boing!

Bounce through 12 sky levels with Bunny, a cat in a crown and a very noisy duck. Pop the smiling stars with unlimited shots. Pink lightning pegs split the ball into three, and a catch in the flying bucket earns a rainbow shot.

- [Play Bunny Boing!](https://beau-gosse-dev.github.io/projects/bunny-boing/)
- Tap or click to launch. Hold and drag to aim, then release to fire. On a keyboard, use the arrow keys and Space. Escape pauses and M toggles sound.
- Open Pause and choose Levels to play any board. Each browser remembers the last level, best scores and medals. Clear a board in fewer shots to earn more medals.
- [Game source](projects/bunny-boing/) includes the artwork, sound effects and [Lilita One font license](projects/bunny-boing/art/OFL.txt).

### 3D Models

Printable watch tools and scale models, with previews, printing notes, and downloadable files.

- [Browse the 3D Models gallery](https://beau-gosse-dev.github.io/projects/3d-models/)
- [Model files and gallery source](projects/3d-models/)
- Includes bracelet sizing cones, the Cedarburg HO house and garage, and the stronger Revision 3 expansion-band stretcher.

### Face Country Guessing Game

Test your knowledge of facial characteristics across different countries. Can you guess which country a person is from based on their appearance?

- [Play the Face Guessing Game](https://beau-gosse-dev.github.io/projects/face-guessing-game/index.html)

### Warzone Drop Selector

Can't decide where to drop in Warzone? Let the algorithm decide your fate! A fun tool that randomly selects a drop location on the Verdansk 2025 map.

- [Try the Warzone Drop Selector](https://beau-gosse-dev.github.io/projects/warzone-drop-selector/index.html)

### Civil War Field Companion

A searchable visual companion to *The Civil War & Reconstruction* podcast, with episode maps, timelines, people, command structures, and historical images.

- [View the Civil War Field Companion project](https://beau-gosse-dev.github.io/projects/civil-war-field-companion/)

- Editable source: [`apps/civil-war-field-companion`](apps/civil-war-field-companion/)
- Generated site: `projects/civil-war-field-companion/` (replaced when publishing)
- Episode transcripts stay local in the app's ignored `data/transcripts/` folder and are not included in this repository.

To work on the companion, run `pnpm install --frozen-lockfile` and `pnpm dev` from its source directory. Commit source changes, then run `pnpm publish:github` there to build and publish through this repository.

This project was 100% vibe-coded with Cursor.

## Development

To run this website locally:

```bash
# Clone the repository
git clone https://github.com/Beau-Gosse-dev/Beau-Gosse-dev.github.io.git

# Navigate to the project directory
cd Beau-Gosse-dev.github.io

# Start a local server
python -m http.server
```

Then open your browser and visit: `http://localhost:8000`

## Technologies

- HTML5
- CSS3
- JavaScript (Vanilla)
- Responsive Design

## License

Website code uses the repository's MIT license. Model files, model source, documentation, and previews under `projects/3d-models/models/` have [project-specific licenses](projects/3d-models/models/LICENSE.txt): Beau's original models and contributions use CC BY-NC-SA 4.0; the original watch-cleaning baskets and images retain gpraceman's CC BY-NC 4.0 license, with credit to muddtt.

## Contact

GitHub: [@Beau-Gosse-dev](https://github.com/Beau-Gosse-dev)
