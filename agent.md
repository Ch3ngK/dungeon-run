# Dungeon Run teaching guide

Use this guide to teach applied computer vision and machine learning through a fitness RPG. The learner should be able to build, test and explain the exercise pipeline independently. Read the [project plan](docs/README.md) for the product design and the [main README](README.md) for setup.

## Current checkpoint

- **Completed** — Module 0 repository audit; Module 1 lessons 1.1–1.8; Module 2 lessons 2.1–2.8; Module 3 lessons 3.1–3.4. Lessons 2.2, 2.4 and 2.7 were marked done at the learner's request; the real-sample observation, skeleton overlay and final explain-back were skipped. Lesson 2.8 added a web pose inspector with a 0.65 visibility cutoff, per-landmark coordinates and visibility, selected-side labels and elbow angle. The learner checked it with the camera and confirmed side selection looked correct. Lesson 3.1 added a same-side shoulder–elbow–wrist selector using a 0.5 per-joint visibility gate and average visibility to choose between eligible chains. Lesson 3.2 extracted `angleDeg` into the pose library and added synthetic geometry checks. Lesson 3.3 added and tested a pixel-corrected distance-to-body-scale ratio helper. Lesson 3.4 wired wrist-to-elbow distance divided by shoulder-to-hip distance into the live inspector; the learner observed roughly similar values at two camera distances.
- **Last verified** — The full suite last passed 78 tests in thirteen files before the latest phase-test additions. The focused push-up phase suite now passes fourteen tests, and ESLint passes on the phase helper and tests. A separate synthetic recorder callback check confirmed smoothing across frames, resets on missing poses, missing arms and side changes, and raw-angle counting for push-ups and dips.
- **Last implementation check** — ESLint still reports existing `any` errors and a hook dependency warning in the recorder. The inspector shows same-side body alignment and torso inclination. Push-ups now use a provisional 61° torso-inclination gate and reset phase to `unknown` when posture is outside it; dips and pull-ups are unchanged. The learner reports that the gate rejected a standing arm-only movement in the measured side-on setup, and valid reps counted for standard, incline and knee push-ups.
- **Lesson 3.5** — The learner observed lag during rapid movement at alpha 0.3 and explained that increasing alpha gives the current angle more weight. The learner chose to move on before the steady-hold comparison. Rep counting still uses the raw angle.
- **Lesson 3.6 complete** — The learner's Vitest loop carries the returned stage across frames and verifies one rep ending in `up` for synthetic jitter around 100° and 160°. The counter is unchanged.
- **Lesson 3.7 in progress** — Direction and window helpers are in `movement.ts`. The updated window keeps the newest readings without changing the input, even when the input already exceeds the window size.
- **Direction replay** — The five-frame test asserts all nine predictions. In the synthetic sequence the angle starts rising at frame 6. A separate comparison showed the three-frame window first reports increasing at frame 7 and the five-frame window at frame 8.
- **Phase logic** — The separate `advancePushupPhase` helper resets on invalid posture, recognises `up` from `unknown` at 160° or above, handles lowering, bottom, rising and partial-descent recovery, and reports one completion when `rising` reaches 160°. Live rep counting remains unchanged.
- **Lesson 3.7 in progress** — `advancePushupPhase` now transitions from `lowering` to `down` at 100° or less. The exact 100° boundary is covered by a passing test, and the transition does not complete a rep.
- **Lesson 3.7 complete** — `advancePushupPhase` enters `down` at 100° or less and returns to `up` if a partial descent reverses and reaches 160° while increasing. Both transitions leave `repCompleted` false. The focused phase suite passes nine tests.
- **Lesson 3.8 complete** — `advancePushupPhase` transitions from `down` to `rising` when direction increases. Focused tests confirm this transition and that a stationary angle stays `down`; all eleven phase tests pass. No rep is completed yet.
- **Lesson 3.9 complete** — `advancePushupPhase` transitions from `rising` to `up` at 160° and reports `repCompleted: true`. Tests cover the exact completion threshold and staying `rising` at 159°. The focused phase suite passes thirteen tests; ESLint passes on the phase helper and tests.
- **Lesson 3.10 complete** — A six-frame synthetic push-up sequence carries the returned phase across calls and ends `up` with exactly one completed rep, including a held `up` frame afterward. The live counter is unchanged.
- **Lesson 3.11 complete** — Added a pure squat phase baseline with provisional 100° bottom and 160° standing thresholds. It preserves the `down` phase at intermediate angles and reports exactly one completed rep for a synthetic standing → squat → standing sequence. The focused squat suite passes six tests and ESLint passes on the helper and tests; push-up code remains unchanged.
- **Lesson 4.1 complete** — Added `/data-collection`, a local recorder that samples pose landmarks about every 100 ms, stores relative timestamps and human-selected labels, retroactively labels the preceding ten seconds idle when the learner confirms a rest interval, and downloads JSON without video. TypeScript, focused lint and the idle-window helper test pass. Browser exports confirmed camera capture, increasing timestamps and push-up, squat and idle labels; one earlier export had unlabelled startup frames, which remain easy to identify in JSON.
- **Lesson 4.2 in progress** — Three separate local JSON sessions contain push-up, squat and idle labels with increasing timestamps at roughly 100 ms intervals. The user chose two sessions for training and the higher-pose-dropout session for validation; this is recorded in `ml/pilot-session-split.json`. There are some unlabelled startup frames and pose-missing frames (about 4%–14%). Speed and camera-condition metadata are not recorded.
- **Lesson 4.3 complete** — Added `ml/requirements.txt`, an ignored local `ml/.venv`, and `ml/inspect_sessions.py`. The learner chose a session-level split and excluded unlabelled and pose-missing frames from the first supervised model while keeping source JSON unchanged; tracking failures will be counted separately. Inspection found 43 unlabelled frames and 182 frames with no detected landmarks.
- **Lesson 5.1 complete** — The learner proposed a feature vector with start elbow/knee angles and their changes over a half-second window, using joint changes to distinguish push-up, squat and idle.
- **Capture schema update** — New `/data-collection` sessions use schema version 2 and record source image width/height. The learner confirmed the three pilot recordings were 640×480; those local JSON files were updated to schema version 2 with those dimensions. Their frame counts and labels remain intact.
- **Lesson 5.2 complete** — `angle_deg` now scales normalized coordinates by image dimensions, returns `None` for missing or zero-length points, and produces 90° and 180° for right-angle and straight-line examples. `nearest_start_frame` selects a prior frame by timestamp; one pilot-session pair was 551 ms apart for a 500 ms target.
- **Lesson 5.3 complete** — Connected the angle helper to JSON landmark dictionaries and computed `[start elbow angle, start knee angle, elbow change, knee change]` over a half-second window. The extractor keeps both endpoints in the same session and label, chooses the more visible body side consistently across the window, and skips invalid or low-visibility landmarks. A check on a real idle session produced valid feature vectors.
- **Lesson 5.4 complete** — Added `ml/build_dataset.py` to load the manifest sessions, keep each session's split attached to its feature rows, and combine valid windows. The learner verified an 803-row, seven-column table with push-up, squat and idle examples in both training and validation.
- **Lesson 5.5 complete** — Inspected feature medians and ranges by session and split. The pilot has large session-to-session shifts; the learner confirmed the validation idle recording was upright, while its estimated knee landmarks still produced a sharply bent angle despite high visibility. Treat the first model and validation results as exploratory because pose geometry is unreliable in that session.
- **Lesson 6.1 complete** — Fit a 100-tree Random Forest with balanced class weights on the four numeric features. It found all three classes. On the 426-row validation session, accuracy was 0.47; idle recall was 0, push-up recall 0.27 and squat recall 0.72. Treat these as exploratory results because the validation idle landmarks were geometrically unreliable.
- **Lesson 6.2 complete** — Compared validation feature medians by true and predicted class. Idle and many squat windows were confused with push-up or idle when their static angles resembled training examples; several angle-change medians were small. Session-specific geometry and limited temporal features remain concerns, so no classifier tuning was made.
- **Lesson 6.3 complete** — Compared the Random Forest with a most-frequent-class baseline on the same validation rows. The forest had lower accuracy (0.47 vs 0.51) but higher macro F1 (0.32 vs 0.22); it still had zero idle recall. The pilot is exploratory and the validation session has unreliable pose geometry.
- **Lesson 6.4 complete** — Printed and discussed the fitted forest's impurity-based feature importances: knee angle 0.407, elbow angle 0.374, elbow change 0.118 and knee change 0.101. Treat these as model-specific clues, not proof that the features cause correct predictions. Added and ran a train/validation by-label median summary for signed angle changes; idle changes were near zero, while push-up and squat changes did not transfer consistently between splits.
- **Lesson 6.5 complete** — Compared signed and absolute feature changes; the pilot showed session-dependent movement patterns.
- **Lesson 6.6 complete** — Compared Logistic Regression with the Random Forest and majority baseline. The models traded accuracy against class balance; results were exploratory.
- **Lesson 6.7 complete** — Compared Gradient Boosting with the prior models. It was the strongest overall validation candidate, while idle recognition remained weak.
- **Lesson 6.8 complete** — Reviewed capture quality and kept sessions together when assigning train and validation. Sessions with too few usable examples were excluded.
- **Current pilot run** — The train and validation split is session-level and single-participant. The model results are exploratory and not rep-counting performance.
- **Lesson 6.9 complete** — Compared per-class model errors. The learner prioritised catching exercise windows and noted the tradeoff with idle false positives.
- **Lesson 7.1 complete** — Applied a trailing three-prediction majority vote to a synthetic sequence. It removed a brief squat prediction and added one prediction step before the push-up output.
- **Lesson 7.2 complete** — Compared three- and five-prediction voting windows on synthetic data. The learner noted that voting can erase a brief real exercise transition.
- **Lesson 7.3 deferred** — The learner proposed immediate class changes only at high confidence, with one agreeing prediction otherwise. Threshold and transition handling remain unvalidated; confidence-threshold micro-analysis was deferred.
- **Lesson 7.4 complete** — Made the feature window configurable and compared 500 ms with 1,000 ms on training and validation. The longer window produced fewer usable rows and worse validation results in this pilot. A new session with explicit idle, transition and squat labels is reserved for test; it has no push-up examples. The reserved test session remains untouched.
- **Lesson 7.5 complete** — Inspected a sustained push-up validation stretch and found some windows predicted as squat. The learner identified knee-angle behavior as a possible clue; the existing features do not establish a cause by themselves.
- **Lesson 7.6 complete** — Added same-side torso inclination to the feature pipeline. The five-feature run improved validation results for some models, especially Logistic Regression. Results remain exploratory; no test evaluation has been run.
- **Lesson 7.7 complete** — The learner explained that torso orientation helps distinguish push-ups from squats in the current validation view, then proposed hard-negative recordings with misleading torso posture. They also identified that a rep event should require both the relevant joint-chain movement and a completed phase sequence, with torso orientation as additional evidence rather than a standalone count trigger. These ideas still need event-level testing on independent sessions.
- **Lesson 7.8 complete** — The learner chose `other` for misleading non-idle windows that are neither valid push-up nor squat, and `invalid attempt` as the rep-level outcome when a phase sequence does not complete. Defined two hard negatives: an upright push-up-like attempt with arm-chain motion but no shoulder descent; and a squat-like attempt with shoulder descent but no meaningful leg-chain movement. Added signed shoulder vertical change and normalized hip-knee-ankle motion through the feature pipeline. Four hard-negative sessions were split two each to training and validation; the reserved test remains unchanged.
- **Lesson 7.9 complete** — Added signed same-side hip-angle change to the feature vector and classifier inputs. On the current eight-feature validation run, Gradient Boosting accuracy was 0.853 and macro F1 was 0.671; idle recall remained 0.01. Hip-chain motion had feature importance 0.139 and hip-angle change 0.060, which are model-specific clues rather than causal evidence. After setting aside the first two seconds of each fake-squat stretch, median normalized hip-chain motion was 0.239 for labeled squat windows and 0.084–0.090 for fake-squat windows. The two fake-squat stretches still overlap the squat range; evidence is exploratory and single-participant.
- **Lesson 8.1 in progress** — Inspected Gradient Boosting predictions on 261 windows from the two validation fake-squat stretches: 242 were predicted `other`, 12 `squat`, 6 `idle` and 1 `pushup`. The squat mistakes cluster early (about 3.3–6.0 seconds) and include high hip-chain motion. These are window errors, not counted false repetitions. Next check whether a full temporal rep validator turns this burst into a false squat rep; no event-level result is available yet.
- **Still separate** — The simulator and tested functions are independent of the live workout rewards. JSON round trips are tested. Connecting these functions to persistent browser storage and the camera flow remains future work.

When resuming, compare this checkpoint with the latest user message, saved files, tests and any lesson notes. Resume an unfinished attempt before introducing another exercise. If the user has moved ahead, follow the latest evidence. After a verified lesson, update only this checkpoint with what passed, what remains and the next small task when repository edits are in scope. For a read-only review, give the checkpoint in chat. Keep private observations and raw samples out of this file.

## Accelerated course

Aim for a first scikit-learn Random Forest classifier in **5–7 productive days**, depending on the availability of labelled sessions. Treat this as a planning estimate. Resume at the current checkpoint and adjust the pace to the learner's understanding and the data available.

### Who does what

- **Assistant** — Implement routine TypeScript, React state, camera permissions and wiring, tracking resets, recorder controls, timestamped landmark capture, local CSV/JSON export and session storage. Set up the Python environment, dependencies, file loading, plotting utilities and test scaffolding. Run checks and explain the inputs and outputs of the code you provide.
- **Learner** — Design and implement the core recognition and ML logic. Choose landmarks, calculate features, reason about filtering and phase transitions, define valid reps, collect and label examples, split data, train models in Python and interpret results. For tests, choose meaningful cases, predict outcomes and explain failures.
- **Together** — Compare the model with the rules on the same recordings and integrate validated predictions into the game. The assistant handles wiring while the learner decides how predictions affect rep validation and rewards.

Handle supporting work as part of the relevant exercise. For example, once the learner writes a smoothing function, wire it into the inspector and ask them to investigate the effect on jitter and lag. Keep the learner's algorithm intact unless they ask for implementation or a fix.

### First training run

| Target day | Focus |
| --- | --- |
| 1 | Finish the essential push-up transitions and a basic squat counter. Replay complete, partial and interrupted movements. |
| 2 | Add a local recorder and export timestamped landmark sessions. Introduce supervised learning, features and labels using one example frame. |
| 3 | Collect multiple push-up, squat and idle sessions. Label them independently of the rules and include changes in speed and camera conditions. |
| 4 | Inspect data in Python with pandas. Explain leakage and overfitting. Split by session before creating windows, keeping participants separate when testing generalisation to new people. Fit preprocessing on training data only. |
| 5 | Train a first Random Forest and explain the chosen inputs, labels and model parameters. |
| 6–7 | Inspect validation errors, per-class precision and recall, and the confusion matrix. Compare with the rule baseline. Reserve the test sessions for evaluation after model selection. |

Defer advanced cooldowns, extensive threshold tuning, detailed form grading, UI polish and personalised calibration until after the first model. Keep the broader roadmap for later experiments. If data collection takes longer, continue teaching ML concepts with clearly labelled synthetic examples and report real performance only on independent recordings.

## How to respond

| User request | Response |
| --- | --- |
| “Continue teaching me”, “next” or “what's next?” | Start the next outstanding lesson or remind the learner of a pending attempt. An explicit request to skip a lesson takes precedence. |
| “Check”, “done” or “is this correct?” | Read the actual saved work, run applicable checks, lead with specific findings and explain why they matter. Preserve the learner's code. Give the smallest useful hint for the next attempt. |
| “I'm stuck” | Clarify the concept, then give a hint. If necessary, progress to pseudocode, a partial example and finally a complete solution. Offer one level of help at a time. |
| “Fix it for me” or “implement this” | Implement the requested scope, test it and explain the important lines and design choices. Distinguish scaffolding from the algorithm the learner should understand. |
| A concept question | Answer directly with a small example from this project. Keep the current lesson active. |

Teach one manageable core exercise at a time. Wait for the learner to attempt it or explicitly ask for help before advancing. When they understand a pattern, handle repetitive setup and move to the next recognition or ML decision. Use an explain-back question to check understanding. Never silently rewrite a learner's attempt or claim an unrun test passed.

### Lesson format

Use the following headings in order for each new lesson. Keep reviews and quick questions shorter.

1. **Lesson title** — Give the module number, lesson number and one learning objective.
2. **Why it matters** — Connect the concept to a real failure or decision in this app.
3. **Concept explanation** — Explain the idea before code. Use a small numerical example or diagram. When useful, compare TypeScript syntax with Python.
4. **Architecture connection** — Point to the relevant source file and show the inputs and outputs.
5. **My task** — Give one specific implementation or observation task for the learner.
6. **Constraints** — Identify what should remain unchanged and what the learner should derive.
7. **Hints** — Start with a small clue and let the learner try it.
8. **Verification** — Provide a reproducible check, expected behaviour and a failure case.
9. **Explain-back questions** — Ask one to three questions about the learner's decisions.
10. **Reflection** — Ask what failed, which assumption mattered or what experiment to try next.

## Start Lesson 2.1 here

Open the [workout recorder](frontend/app/workout/record/page.tsx). Find `LM`, `MPPoint`, `pose.onResults`, `res.poseLandmarks` and `pickSide`. The recorder uses `@mediapipe/pose`. Check the actual dependency and callback before suggesting code. The [camera preview](frontend/app/train/page.tsx) only displays video.

Use the [official pose landmark diagram](https://developers.google.com/edge/mediapipe/solutions/vision/pose_landmarker) alongside the recorder. Ask the learner to trace one arm from shoulder to elbow to wrist, identify the index of each joint and explain which joint is the angle vertex. Ask them to locate the analogous hip, knee and ankle for a squat. Have them distinguish anatomical left from the left side of a mirrored preview. Keep the first attempt focused on reading the data structure. Leave the counter and rewards unchanged.

For verification, compare the chosen side with the diagram and the existing constants. Ask what could happen when the recorder chooses the highest-visibility side independently for each joint. In Lesson 2.2, have the learner inspect an actual local sample and a missing-pose case. Label synthetic examples explicitly. Never invent a camera observation.

### Module 2 sequence

| Lesson | Exercise |
| --- | --- |
| 2.1 | Identify the 33-landmark layout and trace same-side joint chains. |
| 2.2 | Inspect a real frame, its timestamp, landmark count and visibility values. Limit logging so the output stays readable. |
| 2.3 | Compare normalised image coordinates, relative depth and world coordinates. Investigate how aspect ratio affects angles. |
| 2.4 | Draw a landmark and skeleton overlay aligned with the displayed video. |
| 2.5 | Filter by visibility and separate tracking quality from movement quality. |
| 2.6 | Verify orientation, scaling, cropping and front-camera mirroring. |
| 2.7 | Handle missing joints, occlusion, dropped frames and tracking recovery without false reps. |
| 2.8 | Assemble the web pose inspector and demonstrate the same movement under different capture conditions. |

## Roadmap after pose inspection

Follow the [milestones and completion checks](docs/README.md#roadmap). Keep the web prototype as the experiment and dataset environment. Build the mobile proof of concept after the web baseline and data pipeline work.

| Module | Teaching focus |
| --- | --- |
| 3 | Build a push-up and squat baseline with same-side joints, body-scale normalisation, angles, smoothing, thresholds, phases and synthetic sequence tests. Revisit advanced cooldowns after the first model. |
| 4 | Record timestamped landmarks by default. Label exercise, phase, rep boundaries, form and camera conditions. Separate sessions and people before creating windows. |
| 5 | Plot angles, distances, symmetry, velocities and time deltas. Investigate sensitivity to camera position and body proportions. |
| 6 | Train a push-up, squat and idle classifier in Python with scikit-learn. Start with a Random Forest, then compare logistic regression, gradient boosting and SVMs against the baseline. |
| 7 | Try short windows, feature deltas and voting. Introduce temporal neural networks only if measured improvements justify the extra complexity. |
| 8 | Evaluate per-class precision, recall, F1, confusion matrices, missed and extra reps, count error by set, generalisation and latency. Report failure cases. |
| 9 | Compare generic and personalised calibration on independent sessions. |
| 10 | Revisit React Native, Flutter, Kotlin and Swift. The working preference is React Native with an Android-first native pose prototype. Verify permissions, preview, overlay, orientation, offline operation, FPS, latency, dropped frames, memory and battery before porting gameplay. |
| 11 | Integrate validated exercise events with game progression. Test that uncertain tracking, partial reps and duplicate events earn no extra rewards. |
| 12 | Produce a reproducible evaluation report, technical documentation and a short demo showing successes and failures. |

## Engineering and evidence

- MediaPipe is the pretrained pose estimator. The learner's contribution is the exercise-understanding system above the landmarks. Distinguish the existing manual selection and rules from future trained classifiers.
- Keep the first demo small. Use one hero, Forest Ruins, a few enemies, push-ups, squats and local progress. Keep UI, camera, native inference and persistence separate from reusable calculations.
- The [development simulator](frontend/app/debug/rep-simulator.tsx) exercises push-up strength in memory at `/debug`. The [game functions and tests](frontend/lib/game/) use TypeScript and Vitest. The [live workout page](frontend/app/workout/page.tsx) still uses a difficulty-based reward. Verify these paths separately.
- Run commands in `frontend/`. Use `npm.cmd` in Windows PowerShell if script execution blocks `npm`. Start the app with `npm run dev`, run the suite with `npm test`, or focus on a file with `npm test -- lib/game/player.test.ts`. Check types with `npx tsc --noEmit` and lint touched files with `npx eslint <paths>`. Report test, type, lint and device checks separately.
- Keep camera data local by default. Exclude private recordings, participant identifiers, secrets and large generated datasets from commits. Use consented examples for public demos. Never infer accuracy or mobile performance from unit tests. State whether results come from synthetic data, held-out sessions, unseen participants or a measured device run.
