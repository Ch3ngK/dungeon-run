# Dungeon Run · Project plan and mobile game vision

[Back to the playable web prototype](../README.md) · [Player experience](#player-experience) · [Architecture](#architecture) · [ML experiments](#ml-experiments) · [Roadmap](#roadmap)

**Dungeon Run is a fitness RPG where real movements build a pixel-art hero.** The goal is an offline mobile game that uses a phone camera to recognise exercises, count complete repetitions and turn them into character progression. The web app will remain available as a playable demo and a place to inspect, record and replay movement data.

The central research question is whether a model trained on pose landmarks can help count valid repetitions more reliably than hand-written rules, at a latency a phone can sustain.

## Player experience

Imagine starting a run in **Forest Ruins**. You prop up your phone, step into view and check that the skeleton overlay follows your movement. A short calibration establishes your starting position. You complete a set, see which reps counted and take the resulting stats into a turn-based fight. Defeating enemies earns XP and gear. Your progress stays on the device between sessions.

| During a workout | Planned game response |
| --- | --- |
| Complete a valid push-up | Gain strength, which increases attack power. |
| Complete a valid squat | Gain agility, which increases available mana. |
| Stop halfway through a repetition | Show the incomplete movement without awarding a stat. |
| Move out of frame | Pause counting, explain what the camera lost and wait for a stable starting pose. |
| Hold a pose or stand idle | Keep the current count. A held pose earns no additional rewards. |

For example, the proposed starting balance is **10 STR and 0 AGI**. Three accepted push-ups, two accepted squats and one rejected attempt would end at **13 STR and 2 AGI**. The one-point rewards are a testable starting point. Playtesting will determine how quickly a character should grow.

The first mobile milestone focuses on one character, one dungeon, a few enemies, a boss and two exercises. The existing web biomes can stay playable while the recognition system matures. Multiplayer, social features, nutrition tracking, procedural worlds and a larger inventory are outside the initial scope.

## Where the project stands

| Status | What exists |
| --- | --- |
| **Published web prototype** | Next.js, React and TypeScript. Webcam workouts, a rule-based rep counter, manual aerobic logging, local saves, equipment, skills, four biomes and turn-based battles. |
| **Tested game baseline** | A [camera-free simulator](../frontend/app/debug/rep-simulator.tsx) and [TypeScript game functions](../frontend/lib/game/) for player state, exercise rewards, XP, combat and save validation. These experiments are separate from the live workout flow. |
| **Planned** | Squat tracking, automatic exercise classification, per-rep validation, labelled data, a custom model, measured evaluation and a native mobile camera prototype. |

### Follow a workout through the current code

1. The [workout screen](../frontend/app/workout/page.tsx) offers incline, knee and standard push-ups, dips and pull-ups. The player chooses the exercise difficulty.
2. The [recorder](../frontend/app/workout/record/page.tsx) opens the front camera and sends frames to the pretrained MediaPipe Pose model. The three push-up variants share one counter. It enters the down position at an elbow angle of 100° or less and counts a rep when that angle reaches 160° or more.
3. Finishing a session writes the count, form flag and selected reward to browser storage. The workout screen currently awards the difficulty bonus even if the count is zero. The form flag mainly reflects landmark visibility.
4. [Combat](../frontend/app/game/fight/page.tsx) uses strength for attack and agility for mana. Victories award XP, with each level costing the current level multiplied by 100. The [dungeon selector](../frontend/app/game/page.tsx) unlocks Forest Ruins, Ice Temple, Lava Cavern and Shadow Fortress at levels 1, 2, 4 and 6.

The first engineering priority is to make rewards depend on validated repetitions. The game must also distinguish an incomplete movement from an observation the camera could not reliably capture.

## Architecture

The proposed design gives the web camera, a mobile camera and a recorded session the same entry point into movement analysis. A debug button can exercise the game rules directly.

```mermaid
flowchart TD
    W[Browser camera] --> MW[MediaPipe on web]
    M[Phone camera] --> MM[MediaPipe on device]
    MW --> P[Timestamped pose landmarks]
    MM --> P
    P --> D[Optional landmark recording]
    D --> R[Labelled session replay]
    R --> F[Preprocessing and features]
    P --> F
    F --> B[Rule-based baseline]
    F --> C[Custom classifier]
    B --> V[Movement phases and rep validation]
    C --> V
    V --> E[Exercise event]
    S[Debug controls] --> E
    E --> G[Stats, combat and progression]
    G --> L[Local save]
```

### What the project builds

[MediaPipe Pose Landmarker](https://developers.google.com/edge/mediapipe/solutions/vision/pose_landmarker) supplies a pretrained pose estimator with 33 body landmarks. The current recorder uses the older `@mediapipe/pose` package. The planned exercise models will be trained separately on movement data.

| Component | Responsibility |
| --- | --- |
| Platform adapters | Open the camera, handle permissions, rotation and mirroring, run pose inference and attach frame timestamps. Keep video frames on the device. |
| Pose processing | Check visibility, choose a consistent side of the body, handle missing joints, correct image aspect ratio and normalise distances against body size. Compare image and world coordinates. |
| Feature extraction | Calculate elbow, knee and hip angles, torso inclination, relative distances, symmetry, velocities and changes over time. Smooth noise while measuring the delay introduced. |
| Exercise analysis | Identify the exercise and movement phase, check the range of motion, reject incomplete reps and recover from tracking gaps. |
| Game logic | Apply a completed rep once, update player stats, calculate combat and carry leftover XP through level-ups. Keep the calculations independent of React and storage. |

A candidate push-up follows `UP → LOWERING → DOWN → RISING → UP`. A single frame can suggest a position. The ordered sequence provides evidence that a complete repetition occurred.

The proposed event carries an exercise type, completion flag, form result, confidence and timestamp. For example, a classifier might give push-up 45%, squat 40% and idle 15%. The highest score alone cannot establish that a rep occurred. Uncertain observations should withhold rewards until there is sufficient evidence.

### Proposed repository layout

Only `frontend/` contains the published application today. Introduce the other directories as their responsibilities become necessary.

```text
frontend/                 Web game, pose inspector and data collection
mobile/                   Phone UI, native camera and inference adapters
packages/
  pose-core/              Landmark types, geometry, filtering and features
  exercise-core/          Movement phases, counting and form rules
  game-core/              Player state, combat, rewards and events
ml/                       Python training, evaluation and model export
datasets/                 Local recordings, labels and split manifests
docs/                     Plans, experiment reports and demo notes
```

## ML experiments

### 1. Establish a reproducible baseline

Start with push-ups and squats. Build a landmark inspector that shows visibility, selected joints, raw and smoothed angles, timestamps and the current phase. Replay synthetic sequences for complete and partial reps, threshold jitter, long holds, sudden jumps and lost tracking. Replaying the same input should produce the same count without a camera.

### 2. Collect and label sessions

Record timestamped landmarks by default. Keep raw video out of standard exports and private recordings out of Git. Each session should identify the participant by a pseudonymous ID and record the session ID, exercise, camera orientation, distance and lighting when known. Label phases, rep boundaries and observable form criteria separately from the algorithm's predictions.

Include different speeds, partial movements, idle periods, transitions between exercises and temporary occlusion. Record several sessions per participant. Keep all frames and overlapping windows from a session together during splitting.

With one participant, report performance on unseen sessions. With multiple participants, reserve entire people for testing. Fit preprocessing on training data, choose thresholds and models on validation data, then evaluate the selected pipeline on the reserved test set.

### 3. Train and compare

The first supervised task is **push-up, squat or idle classification**. Use Python, NumPy, pandas and scikit-learn to compare logistic regression, random forests, gradient boosting and support vector machines. Use plots and confusion matrices to investigate which features and camera conditions explain errors.

Compare the rule-based and learned pipelines on the same recordings. Start with the same rep validator so changes in count error can be traced to the classifier. Then test phase prediction and per-rep form classification separately. Compare short windows, feature deltas and majority voting before considering a 1D CNN, GRU, LSTM or temporal convolutional network in PyTorch.

### 4. Measure what reaches the player

| Question | Evidence to publish |
| --- | --- |
| Does the model recognise the exercise and phase? | Per-class precision, recall, macro F1 and confusion matrices. |
| Which repetitions does the game reward? | Match predicted and labelled reps one-to-one using a documented timing tolerance. Report missed reps, extra reps, false rewards per idle minute and mean absolute count error per set. |
| Does it generalise? | Break down errors by participant, session, speed, viewing angle and lighting. Compare generic thresholds with personal calibration. |
| Can a phone sustain it? | Report device and model versions, processed FPS, dropped frames, median and 95th-percentile latency, CPU, memory and battery use over a timed session. |

A set with ten real reps, one missed rep and one extra detection still displays ten. Reporting both event errors and count error makes that failure visible. Keep a more complex model only if its measured benefits justify the added latency and maintenance.

### Pilot validation plots

These figures show exploratory, single-participant validation data. They are not test-set results, and the reserved test session is not shown.

![True exercise labels, model predictions and top class scores over the validation session](images/validation-timeline.png)

*The top panel compares true labels with Gradient Boosting predictions. Red crosses mark incorrect predictions in the confidence trace below.*

![Elbow and knee feature values around a labeled idle and transition interval before squats](images/transition-feature-window.png)

*The highlighted regions show the relabeled idle buffer and the transition interval excluded from the initial three-class model.*

### Hard-negative feature investigation

The following exploratory plots compare validation windows from labeled squats and the two fake-squat stretches. After the first two seconds, median normalized hip-chain motion was 0.239 for labeled squat windows and 0.084–0.090 for fake-squat windows. The distributions overlap, so this is evidence for a useful signal, not a validated threshold.

![Hip-chain motion over time with the first two seconds marked](../ml/hip-chain-after-setup.png)

*The dashed line marks two seconds after each label stretch begins. Large fake-squat spikes occur before it; later fake-squat motion is usually lower than in the labeled squat stretch.*

![Hip-chain motion, hip-angle change and shoulder movement across validation windows](../ml/hip-chain-comparison.png)

*Marker shape identifies labeled squat, first other stretch and second other stretch. Color shows signed shoulder movement; positive values mean down.*

On the current eight-feature Gradient Boosting run, the model predicted 242 of 261 fake-squat windows as `other`, 12 as `squat`, 6 as `idle` and 1 as `pushup`. The squat-window errors cluster early in the stretches. These are window predictions, not false rep counts; event-level behavior has not been evaluated. The analysis uses two validation sessions from one participant, and the reserved test session remains untouched.

## Mobile strategy

Use the web app to establish the baseline and dataset pipeline first. **React Native with TypeScript and an Android-first proof of concept** is the preferred starting point, subject to measurements on a physical device.

| Option | Main advantage | Main trade-off |
| --- | --- | --- |
| React Native + TypeScript | Reuse the pure TypeScript exercise and game logic across platforms. | Integrate native camera and pose inference. The browser API cannot simply be copied into the app. |
| Flutter + Dart | Cross-platform UI and a [MediaPipe vision package](https://pub.dev/packages/mediapipe_vision). | Port the TypeScript algorithms or maintain an interoperability layer. |
| Android + Kotlin | Direct control over [CameraX frame analysis](https://developer.android.com/media/camera/camerax/analyze) and native inference. | A separate iOS implementation would be needed. |
| iOS + Swift | Direct access to AVFoundation and native pose processing. | Requires an Apple development environment and a separate Android implementation. |

The first phone build should request permission, show a live preview, run pose estimation off the UI thread and overlay landmarks. Pass compact landmark results to the shared logic. Verify mirroring, rotation, loss of tracking, backgrounding and offline startup. Measure the camera pipeline before porting combat or equipment.

Choose a model runtime such as LiteRT or ONNX Runtime after checking export compatibility. Compare predictions on identical saved inputs before and after export. Evaluate quantisation against both accuracy and device latency.

## Roadmap

| Module | Deliverable and completion check |
| --- | --- |
| 0 · Repository audit | **Complete.** Trace a frame through the recorder, workout reward and combat calculations. |
| 1 · Game baseline | **Complete.** Vitest checks exercise rewards, XP, damage and JSON save/load without a camera. The development simulator accepts valid and rejected push-ups. |
| 2 · Pose inspection | Inspect real landmark samples, draw the skeleton and verify orientation, visibility and timestamps. |
| 3 · Rule-based counting | Replay full, partial and interrupted push-ups and squats with expected counts. |
| 4 · Dataset | Export labelled sessions and verify that training, validation and test groups do not overlap. |
| 5 · Features | Plot angles, distances and velocities across complete reps and compare camera conditions. |
| 6 · Classical ML | Train the first classifier and compare it with the rules on the same data. |
| 7 · Temporal modelling | Measure whether adding movement history improves decisions enough to justify the delay. |
| 8 · Evaluation | Publish metrics, failure examples and limitations, including what the test population supports. |
| 9 · Personalisation | Compare calibrated and generic thresholds on separate evaluation sessions. |
| 10 · Mobile prototype | Demonstrate live landmarks and profile offline inference on a real phone. |
| 11 · Gameplay integration | Complete a workout, earn verified rewards, clear a dungeon and reload the saved character offline. |
| 12 · Portfolio release | Publish a short demo, architecture notes, reproducible evaluation instructions and a model comparison report. |

### First release demonstration

Show one continuous run from camera setup to a saved dungeon victory. Include an incomplete rep and a tracking interruption so viewers can see how the game handles uncertainty. Replay the same labelled session through the baseline and trained pipeline, then show the measured results alongside the gameplay footage.
