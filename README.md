# Pour Over Timer

A mobile-first brewing timer for V60 and espresso. Live at
[shaarifsajid.github.io/pour-over-timer](https://shaarifsajid.github.io/pour-over-timer/).

## How it works

Coffees and recipes are separate. Pick a coffee (or none), then a recipe:

- **Coffees** hold the bag's details (roaster, origin, process, tasting notes) and its
  starting dial-in per brew type: grinder, clicks, and water temperature.
- **Recipes** hold the method: pour schedules for pour over, dose/yield/time for espresso.
  A coffee can also ship its own recipe, like Golden Hour's V60 schedule.
- Choosing a recipe with a coffee applies that coffee's grind and temperature.
- **Your gear** (on the home screen) sets the grinder and espresso machine. Recipes show
  a starting range in your grinder's own clicks, and a coffee dialed in on a different
  grinder doesn't reuse those clicks. Machine tips (like the Bambino's fixed temperature)
  show in the espresso Dial-in tab.

## Features

- **Pour over timer** that counts up and splits every step into a pour and a wait: it
  tells you what the scale should read and by when, cues you to stop pouring, counts down
  the wait to the next pour, and keeps running through drawdown until you tap Done.
  Steps set their own pour time (`pour`, in seconds); otherwise it assumes about 5g a second.
- **Espresso shot timer** to a tenth of a second, with a ring that turns green inside the
  target window and amber past it.
- **Brew log and dial-in help.** After each brew, log the grind, time, and taste. The app
  suggests the next grind setting, and remembers the grind from your last balanced brew
  inside the target window.
- **Add your own coffees** from the app. Everything is stored on the device; nothing is
  sent anywhere.
- Keeps the screen awake while brewing, uses the wall clock so the timer stays accurate
  when the phone throttles the page, and plays a sound (plus vibration on Android) at each step.
- Built-in recipes from James Hoffmann, Tetsu Kasuya, Matt Winton, Scott Rao, Onyx,
  Prufrock, Blue Bottle, and George Howell, plus three espresso ratios.

## Adding a grinder or machine

Add it to `client/src/lib/equipment.ts`. A grinder lists its starting range for each
grind size; leave `settings` out if you don't know them, and the app falls back to the
recipe's text guidance.

## Adding a built-in coffee

Coffees added in the app live on that phone only. To ship one with the app, add it to
`client/src/lib/coffees.ts`, and any coffee-specific recipe to `client/src/lib/recipes.ts`
with `coffeeId` set to the coffee's `id`.

## Development

```bash
npm install
npm run dev      # local dev server
npm run check    # type-check
npm run build    # production build into dist/
```

Pushing to `main` deploys to GitHub Pages via `.github/workflows/deploy.yml`.

Built with React, TypeScript, Tailwind CSS, shadcn/ui, and Vite.
