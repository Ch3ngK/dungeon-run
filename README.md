# Dungeon Run

<p align="center">
  <img src="frontend/public/home-bg.png" width="540" alt="Dungeon Run pixel art showing a hero doing a push-up at the dungeon entrance">
</p>

**Train in front of your webcam, then take a stronger character into a turn-based dungeon crawl.** Dungeon Run is a playable web prototype that connects exercise tracking to RPG progression.

Can a model trained on body landmarks count valid repetitions more reliably than hand-written rules? The current web app uses a rule-based counter. The plan is to train a custom exercise classifier, compare it with that baseline and bring the game to mobile.

**[Read the full project plan and mobile game vision →](docs/README.md)** for the workout design, machine learning experiments and milestones for an offline mobile release.

## What you can play today

| Feature | How it works |
| --- | --- |
| Webcam workouts | Choose incline, knee or standard push-ups, dips or pull-ups. Watch the live rep count, movement stage and tracking feedback. |
| Character training | Finish a strength session to increase attack power. Log aerobic exercise manually to build agility and increase your mana pool. |
| Dungeon exploration | Start in Forest Ruins. Unlock Ice Temple at level 2, Lava Cavern at level 4 and Shadow Fortress at level 6. |
| Turn-based combat | Choose skills, spend mana and fight regular enemies, elites and bosses. Victories earn XP and can drop gear. |
| Equipment and saves | Equip loot, select up to four skills and keep your character's progress in the current browser using `localStorage`. |

## How the rep counter works

The browser sends webcam frames to **MediaPipe Pose**, a pretrained model that estimates body landmarks. Dungeon Run uses those landmarks to calculate joint angles and track movement between frames. The player selects the exercise.

For example, the [push-up counter](frontend/app/workout/record/page.tsx) measures the angle at the elbow using the shoulder, elbow and wrist. At **100° or less**, it enters the down position. When the angle reaches **160° or more** from that state, it adds one rep. Holding the top position does not keep adding reps.

### Current limitations

The form indicator mainly reflects landmark visibility. The [workout reward](frontend/app/workout/page.tsx) is fixed by difficulty, so finishing a session can grant strength even with zero reps. Validating each rep before awarding progress is the first priority.

## Roadmap

- [x] **Test game rewards without a camera.** Simulate valid and rejected push-ups at `/debug` during development. Run `npm test` from `frontend/` to check the [game logic](frontend/lib/game/).
- [ ] **Connect validated reps to live rewards.** Withhold rewards for incomplete movements, lost tracking and sessions with zero accepted reps.
- [ ] **Improve push-ups and add squats.** Visualise landmarks, track movement phases and handle poor visibility, partial reps and lost tracking.
- [ ] **Build a labelled dataset.** Record timestamped landmark sequences by default, keep raw video out of exports and label exercise type, movement phase and rep boundaries.
- [ ] **Train and compare models.** Start with logistic regression and random forests for push-up, squat and idle classification. Compare the full pipeline with the rule-based counter on held-out sessions and participants.
- [ ] **Publish an evaluation.** Report classification F1, missed and extra reps, and counting error per set. Show where camera angle and lighting affect results.
- [ ] **Build a mobile prototype.** Run pose estimation offline on a phone, check orientation and mirroring, and measure latency, dropped frames and battery use before porting the game.

## Run locally

Use Node.js 22 and npm. The webcam workout needs camera permission and an internet connection to load MediaPipe assets.

```sh
git clone https://github.com/Ch3ngK/dungeon-run.git
cd dungeon-run/frontend
npm ci
npm run dev
```

Open [localhost:3000](http://localhost:3000) and select **Start Training** to reach the player hub. Choose **Train** for a workout or **Start Dungeon** to try Forest Ruins without a webcam.

## Explore the code

The web app uses Next.js, React and TypeScript. Follow a workout from [camera capture and pose processing](frontend/app/workout/record/page.tsx) through [stat updates](frontend/app/workout/page.tsx) to [combat and XP](frontend/app/game/fight/page.tsx).
