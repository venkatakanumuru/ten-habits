# Ten Habits

A daily 10-habit tracker. Bare React Native + TypeScript, iOS-first — no Expo.

Tap each habit done for today. Progress, per-habit streaks, a perfect-day
streak, and a last-7-days grid are kept on-device (AsyncStorage). The day
rolls over at local midnight.

## The 10 habits

1. **No Snooze Button** — get up when the alarm rings. Discipline starts here.
2. **Get Outside Every Morning** — fresh air and natural light.
3. **Walk 8,000–10,000 Steps** — daily goal, non-negotiable.
4. **Train 4–5x a Week** — weekly target (counted Mon–Sun), not a daily must.
5. **Eat High-Protein, Real Food** — meal prep Sunday, home-cooked, whole foods.
6. **Stay on Top of Your Health** — 2–3L water daily, vitamins.
7. **Do Focused Work Every Day** — studies, business, or a skill you're building.
8. **Protect Your Time and Energy** — limit mindless scrolling, say no.
9. **Read 5–10 Pages a Day** — learning as part of the daily routine.
10. **Protect Your Sleep** — 7–9 hours, consistent schedule.

A "perfect day" is all 9 daily habits done (train is weekly, so it's excluded).

## Run locally (Mac)

```sh
npm ci
cd ios && pod install && cd ..
npm run ios        # builds and launches in the iOS Simulator
```

Checks:

```sh
npm run typecheck
npm test
```

## GitHub Actions build

Every push to `main` (and every PR) runs `.github/workflows/ios-build.yml`
on a macOS runner:

1. `npm ci`, typecheck, tests
2. `pod install`, then `xcodebuild` for the iOS Simulator
   (Release, unsigned — JS bundle embedded so the `.app` runs standalone)
3. Boots a simulator, installs and launches the app, takes a screenshot
4. Uploads two artifacts on the run page:
   - `ten-habits-screenshots` — the app running
   - `ten-habits-app-zip` — `TenHabits.app.zip`, ready for Appetize

## See it running live in your browser (Appetize)

No phone, no cable: [Appetize](https://appetize.io) streams an iOS simulator
to your browser. Free tier: 30 minutes/month.

### One-time setup (auto-upload on every push)

1. Create a free account at https://appetize.io
2. In Appetize, open **Account → API token** and copy your token.
3. In this repo: **Settings → Secrets and variables → Actions →
   New repository secret**
   - Name: `APPETIZE_API_TOKEN`
   - Value: your token
4. Push (or re-run the workflow). The run summary prints your live link:
   `https://appetize.io/app/<publicKey>` — open it and tap through the app.

### Manual fallback (no secret)

1. Open the latest Actions run and download the `ten-habits-app-zip` artifact.
2. Unzip it to get `TenHabits.app.zip`.
3. Upload that zip at https://appetize.io (platform: iOS) and open the
   link it gives you.

## Project layout

- `App.tsx` — dark UI: today's checklist, progress, streaks, 7-day grid
- `src/habits.ts` — the 10 habits, streak/progress/weekly logic (pure, tested)
- `__tests__/` — Jest tests for the logic and an app render smoke test
- `ios/` — native Xcode project (bundle id `com.venkatakanumuru.tenhabits`)
