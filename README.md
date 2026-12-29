# 🏰 Dungeon Run

<p align="center">
  <img src="frontend/public/home-bg.png" width="600" alt="Pixel-art hero training at the entrance to a dungeon">
</p>

<p align="center">
  <strong>Turn your workouts into an adventure.</strong><br>
  A webcam fitness RPG where movement powers your hero and every dungeon run starts with you.
</p>

<p align="center">
  <img alt="Next.js" src="https://img.shields.io/badge/Next.js-16-black?logo=next.js">
  <img alt="TypeScript" src="https://img.shields.io/badge/TypeScript-5-3178C6?logo=typescript&logoColor=white">
  <img alt="Status" src="https://img.shields.io/badge/status-playable%20prototype-7c3aed">
</p>

<p align="center">
  <a href="#play-locally">Play locally</a> ·
  <a href="#what-you-can-do">Features</a> ·
  <a href="#movement-recognition">Movement recognition</a> ·
  <a href="docs/README.md">Project plan</a>
</p>

Dungeon Run is a playable web prototype that connects exercise tracking to RPG progression. Train with your webcam, build your character and take them into turn-based dungeon battles.

The app currently counts exercise with hand-written movement rules. An exploratory scikit-learn classifier has been trained on labelled pose sessions; the next research step is to evaluate it on more independent recordings. The learned model is not connected to gameplay.

## What you can do

| 🏋️ Train | 🧙 Grow | ⚔️ Explore |
| --- | --- | --- |
| Track standard, incline and knee push-ups, dips or pull-ups with webcam pose landmarks. | Complete strength workouts, log aerobic exercise, gain stats and equip loot. | Explore four biomes, choose combat skills and battle enemies and bosses. |

Your character and equipment are saved in the current browser with `localStorage`.

## Play locally

**You’ll need Node.js 22 and npm.** Camera workouts need permission to use your webcam and an internet connection to load MediaPipe assets.

```sh
git clone https://github.com/Ch3ngK/dungeon-run.git
cd dungeon-run/frontend
npm ci
npm run dev
```

Open [http://localhost:3000](http://localhost:3000), choose **Start Training**, then select **Train** for a webcam session or **Start Dungeon** to play without a camera.

## Movement recognition

The browser sends webcam frames to **MediaPipe Pose**, which estimates 33 body landmarks. Dungeon Run uses those landmarks to calculate joint angles and follow movement over time. The player chooses the exercise.

For push-ups, the counter uses the shoulder, elbow and wrist. It enters the down position when the elbow angle reaches **100° or less**, then counts a rep when it returns to **160° or more**. A held position does not add repeated reps.

### Current ML work

- A local recorder exports timestamped landmark sessions without saving video.
- Pilot recordings are split by session into training, validation and a reserved test session.
- The Python pipeline extracts elbow and knee angles, their changes and torso inclination, then compares classical classifiers for push-up, squat and idle recognition.
- Current results are exploratory: one participant and one validation session. The reserved test session has idle and squat examples but no push-ups, and has not been used for model tuning.

See the [project plan](docs/README.md) for dataset decisions, evaluation goals and the mobile direction.

## Project status

Dungeon Run is an evolving prototype. The live form indicator mainly reflects landmark visibility, and workout rewards are not yet tied to verified repetitions. The current priority is to make movement recognition and rep validation reliable before connecting them to rewards.

## Explore the code

- [`frontend/app/workout/record/page.tsx`](frontend/app/workout/record/page.tsx) — webcam pose processing and rep counter
- [`frontend/app/data-collection/page.tsx`](frontend/app/data-collection/page.tsx) — local landmark session recorder
- [`ml/`](ml/) — Python data inspection and feature extraction
- [`frontend/lib/game/`](frontend/lib/game/) — game state, rewards, progression and combat logic
- [`docs/README.md`](docs/README.md) — product vision, architecture and roadmap
