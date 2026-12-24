# StoryOnMobile · Final production readiness

24 December 2026 · Mobile only · [Tracker](OPTIMIZATION_TRACKER.md) · [Benchmark tables](OPTIMIZATION_REPORT.md)

## 1. Executive summary

**Hold release.** Local checks pass. No personal device is needed to continue. Use the local suite for daily work, then an approved remote Android session for the first native smoke test. Repeat on iOS before release. No source upload, external build, live API request, runtime dependency change, staging, commit or deployment was performed.

## 2. Completed frontend fixes

- A02 and Q11. A delayed description save preserves a newer draft, even an empty one. Concurrent taps share a submission guard. A completed create stays locked while off screen and dismisses on return without popping a different route. Existing dirty-field, Markdown and conflict checks remain.
- A07, A08 and P08. Scope detail loads, owners and refresh callbacks to one session. Abort abandoned reads. Clear protected state on denied logout and surface uncertainty. A concurrent offline failure cannot hide a denied detail read.
- P03 and P06. Projects and Notifications own their lists. One item list hosts comments or subtasks with the form outside the rows. The fixed Relations preview stays bounded. Keep refresh where supported. Limit initial Work and Board rows. Poll for edge scrolling only near an edge and cancel gestures on blur or background.
- P07, P10 and P12. Reuse permission checks, campaign props and month cells, avoid temporary due-date arrays, and skip an invisible Drawer animation. Existing toast state stays independent of the workspace.
- Q01. Muted text on lavender rose from 3.69 to 4.59 and on peach from 3.98 to 4.94 by relative luminance. Six tested backgrounds meet 4.5. Chips and shared buttons have 44-unit minimum heights. Calendar dates retain 44-unit minimum height and share the card width across seven columns. Switches expose checked state. The drawer backdrop has a button role.

## 3. Remaining frontend issues

Ten findings await native or checkout verification. A02, A08, P03, P06, P07, P08, P10, P12, Q01 and Q11 have local evidence only. No proof of native cookie isolation, gesture timing, saved positions, screen reader behavior, keyboard focus, actual row mounts or component commit frequency. A single shared context still propagates workspace changes. Further splitting needs profiling. All four replacement files were tracked on clean branch sonu at 95860b2. A clean checkout of the eventual release revision remains pending.

## 4. Backend exclusions

A01 remains critical. Server authorization and target workspace consistency are unresolved. A09 still needs complete pagination. A11 still lacks reliable IDs for some relationships. Existing client mitigations remain. No server work was attempted.

## 5. Rendering regression investigation

The historical development mock p95 rose from 48.2889 to 288.77 ms on Home and 44.3101 to 275.1742 on Team. The baseline reproduced this. Every run below keeps 500 projects, 500 members and 1,000 items. All large render controls produce 389,373 and 367,960 markup characters respectively.

| Large control | Home median / p95 ms | Team median / p95 ms |
| --- | ---: | ---: |
| Baseline, keyed clones instead of mock row fragments | 55.8575 / 337.6835 | 52.1347 / 279.3266 |
| After, replay with native mock wrappers alone | 46.5774 / 308.1367 | 44.6869 / 254.7064 |
| After, replay with direct divs | 20.8659 / 28.2661 | 18.9555 / 23.0567 |
| Production React static, before | 7.0904 / 9.0821 | 5.8507 / 11.9245 |
| Production React static, after | 6.9211 / 8.5882 | 5.4473 / 9.1870 |

The replay extracts the full rendered tree once and asserts identical HTML. Both controls bypass app calculations, context, list code and prop updates during timing. Adding the host component layer alone reproduced the tail, including a repeat at 280.7026 / 268.703 ms versus 25.7966 / 25.2405 for bare elements. The CPU profile concentrated samples in development React element creation. Observed GC overlap at the first after-run p95 was 3.8445 / 0 ms, with about 281 ms process CPU each. Extra forced GC between samples also left spikes. Heap churn may contribute. The exact engine trigger and why the historical sample crossed the p95 threshold remain unknown. The mock eagerly expands every row. No native performance regression or improvement follows from this experiment.

## 6. Before-and-after complexity

Costs are time / auxiliary space. N items, P projects, M members, R list rows, V rendered window, D distinct deadlines, H subtasks, C calendar cells (42), E optional events, K concurrent reads. Excludes input arrays.

| Operation | Before | After and trade-off |
| --- | --- | --- |
| Projects, notifications and details row construction | O(R) / O(R) | Expected O(V) / O(V) per window, full traversal still O(R). Native window unmeasured |
| All notifications selection | O(R) / O(R) | O(1) / O(1) reference. Filtered views pay O(R) when inputs change |
| Completed count on typing | O(H) / O(H) | O(1) / O(1) reuse, O(H) / O(1) on changed array |
| Permission check and active campaign filter | O(M+P) / O(P) each render | Same when changed, O(1) reuse with O(P) retained. Save checks current permissions again |
| Deadline set | O(N) / O(N+D) | O(N) / O(D). No temporary mapped array |
| Month construction and event checks | O(C+CE) / O(C+E) peak | O(C) dates retained across taps, O(1) construction on reuse. Rendering still O(C+CE) worst case with early exits and no filtered event arrays |
| Board | O(N) / O(N) partition, periodic drag timer | Same partition, O(1) per edge tick, zero center ticks. One focus listener |
| Session and draft guards | O(1) / O(1) | Same. Parallel read arbitration O(K) / O(K), may wait for slower sibling. Final detail release still scans O(N) |

## 7. Before-and-after rendering results

Windows x64, i5-12450HX, Node 24.19.0, five warmups, explicit GC before each series, 30 samples with performance.now. Median averages observations 15 and 16, p95 uses 29. Small 100/10/20 and large 1000/500/500 items/projects/members. Default development React static markup, full-list mock.

| Full render | Before | After | Repeat |
| --- | ---: | ---: | ---: |
| Home100 | 6.3205 / 44.5923 | 3.2344 / 33.0992 | 4.271 / 37.0108 |
| Team100 | 4.4052 / 5.7048 | 2.0494 / 2.6958 | 1.9047 / 3.0964 |
| Home1000 | 47.9665 / 434.2863 | 45.2781 / 291.2601 | 44.6519 / 293.198 |
| Team1000 | 49.9655 / 313.3011 | 42.4642 / 280.555 | 41.6833 / 288.276 |

All columns show median / p95 ms in order of baseline, after and repeat. See [all operations](OPTIMIZATION_REPORT.md), including higher small summary and key p95. Unchanged helper timings vary between processes. Do not attribute these shifts to app changes.

Run in a fresh PowerShell session at the project root. Use full first. The optional direct, hosts and tree modes are diagnostics only. For production React set NODE_ENV to production and rerun full. Output columns are name, median, p95, process CPU at p95, overlapping observed GC milliseconds and character count where applicable.

```powershell
$env:NODE_ENV = 'development'
$env:STORYON_BENCHMARK = 'full'
node --expose-gc --test --test-name-pattern='host benchmark' tests/components/render.test.cjs
```

## 8. Memory management results

100 synthetic visits released every closed discussion and left zero pending entries. Two owners shared a load until final close. Logout aborted a pending detail read. Tests invoked real cleanup callbacks manually. Node heap used at the end of the full run was 107,668,040 → 105,510,328 bytes. These single process snapshots are sensitive to GC and prove no native heap savings.

## 9. API request counts

| Mock operation | Original audit | Before | After |
| --- | ---: | ---: | ---: |
| Mark read | 11 | 2 | 2 |
| Create comment | 13 | 3 | 3 |
| Status change, details closed | 11 | 11 | 11 |

Status reconciles server totals. An open detail may require another two reads. No automatic retry of uncertain writes.

## 10. Dead code and dependencies

Removed redundant mapped/filter arrays and the CalendarPanel dependency on eventsOnDay. Retain historical test coverage. After Q09 there are 15 runtime and 8 dev declarations, 819 lock paths, 779 installed at inventory. Expo 58.1.4, Router 58.1.1. An isolated Windows npm ci installed 779 packages with Node 24.19.0 and npm 11.17.0. All 105 tests, lint, typecheck, offline Expo check and both exports passed. npm warned that ESLint 9.39.5 is deprecated.

Q09 verified locally. Direct devDependency additions at existing lock versions follow. The existing react-dom override references the React spec. Keep it aligned. No application TypeScript migration.

```json
{
  "typescript": "6.0.3",
  "@types/react": "19.3.4",
  "react-dom": "19.3.0",
  "@babel/core": "7.29.21",
  "@babel/plugin-transform-react-jsx": "7.29.17",
  "@babel/plugin-transform-modules-commonjs": "7.29.17"
}
```

The typecheck uses tsc and JSX declarations. Tests directly import React DOM server and the three Babel tools. A react-only ambient types check passed on this installation. Tests are outside jsconfig. No verified need to pin @types/react-dom or @types/node separately.

Q10. Gesture Handler, Reanimated and Worklets have no direct app imports and zero occurrences among 1,209 Android and 1,215 iOS production JS map sources. Router lists them as optional peers. Expo native autolinking reports all three on both targets. Expo's Babel preset has plugin resolution paths and retained Reanimated requires Worklets. Board uses responder callbacks and animations use React Native Animated. Keep all three until approved clean native build comparisons establish linkage, startup and gesture safety.

## 11. Source lines

50 source files in both revisions. JavaScript lines under src through the last nonblank line increased from 3,238 to 3,307 (+69). The added guards and list ownership account for most of the change. Tests and reports excluded.

## 12. Bundle size

| Production export | Before bytes | After bytes | Change |
| --- | ---: | ---: | ---: |
| Android Hermes | 2,718,993 | 2,723,185 | +4,192 |
| iOS Hermes | 2,731,393 | 2,735,628 | +4,235 |

Same synthetic HTTPS origin and installed compiler. A separate post-change JS export with source maps measured 1,733,207 and 1,739,836 JS bytes respectively. No APK, IPA, installed size or download measurements.

## 13. Automated tests

87 → 105 passing, 0 failed, skipped or cancelled. Four additional Node API tests and 14 React harness tests. Coverage includes late sessions, invalid details, failed reads, duplicate submissions, navigation, draft clearing, Board order, edge scrolling, calendar, accessibility, timers and 500-record list configuration. Static React and manually driven hooks cannot measure commits. Run npm test, npm run lint, npm run typecheck and npx expo install --check. Offline SDK metadata passed with an offline reliability warning. Both production exports and Git whitespace checks passed. No mounted React Profiler, dev build or release binary ran.

## 14. Emulator and cloud results

No Android SDK, adb, emulator, local APK, EAS CLI, gcloud CLI or existing repository emulator workflow detected. Windows cannot run the iOS Simulator locally. No cloud upload or remote execution was authorized. Startup, navigation latency, JS/UI frames, mounted rows, real memory, OS URL handling and cookies remain unmeasured.

## 15. Native checks without personal hardware

**Recommended browser workflow, no local emulator.** These are future instructions. Use only an approved private project, synthetic records and disposable staging accounts.

1. Obtain a signed staging APK from an authorized build owner. If available, skip EAS entirely. Otherwise, after approval, use an isolated checkout, an authorized Expo account and EAS CLI. Review the upload contents and exclude credentials, personal exports and local environment files. Set the public HTTPS staging origin in the Expo preview environment. Use stable approved package identifiers. Run `eas login`, `eas build:configure` and add the following profile under build in eas.json. See [Expo APK builds](https://docs.expo.dev/build-reference/apk/) and [internal distribution](https://docs.expo.dev/build/internal-distribution/).

```json
{
  "preview": {
    "environment": "preview",
    "distribution": "internal",
    "android": { "buildType": "apk" }
  }
}
```

2. Run `eas build --platform android --profile preview` and download the APK. For a remote iPhone use an approved device-compatible signed IPA with supported provisioning or provider re-signing. A simulator artifact cannot run on a remote iPhone. Confirm the signing policy with the account owner.
3. In [BrowserStack App Live](https://www.browserstack.com/docs/app-live/get-started), sign in, upload the approved APK, choose an Android device and launch the session in the browser. Repeat with the IPA and an iPhone. Use App Automate only if an automated native flow is prepared. Alternatively, for an approved Android smoke crawl, select a billed/quota-approved Firebase project and run `gcloud firebase test android run --type robo --app staging.apk --project PROJECT_ID` following [Test Lab](https://firebase.google.com/docs/test-lab/android/command-line). A crawl stopped at sign-in does not cover authenticated scenarios.
4. Test register → terminate → reopen → explicit login → restore → expiry → logout → switch accounts. Verify no private record survives. Try interrupted saves, two drafts, Markdown, cancellation and Back. Open Home, projects, wiki, Team, Board, notifications and item details. Check pull refresh, scroll return, variable heights, large text, TalkBack or VoiceOver, drag/Move, edge cancellation, foreground and midnight. Exercise cold and warm legacy and named URLs with valid staging IDs. Record build, OS, failures and limitations. End the session and follow approved artifact retention rules.

**Optional local or CI alternatives.** No setup required for the browser workflow above. On a provisioned [Android host](https://developer.android.com/studio/run/emulator-commandline) with SDK platform-tools, an AVD created in Device Manager and a staging APK, use these commands. Replace NAME, PACKAGE and record IDs with authorized values.

```text
emulator -list-avds
emulator -avd NAME
# In another terminal after boot
adb wait-for-device
adb install -r staging.apk
adb shell am start -W -a android.intent.action.VIEW -d "storyonmobile:///team"
adb shell am start -W -a android.intent.action.VIEW -d "storyonmobile:///item/WEB-1"
adb shell am start -W -a android.intent.action.VIEW -d "storyonmobile:///item/workItemDetails?itemId=WEB-1"
adb shell dumpsys meminfo PACKAGE
adb shell dumpsys gfxinfo PACKAGE framestats
```

On an authorized Mac with Xcode use a separate [iOS simulator profile](https://docs.expo.dev/build-reference/simulators/) with ios.simulator true and the same preview environment. Run `eas build --platform ios --profile simulator`, unpack the artifact, boot a simulator in Xcode and run `xcrun simctl install booted StoryOnMobile.app` then `xcrun simctl openurl booted storyonmobile:///team`. Repeat with /page/ID and /edit/items and their named routes. Use a profiling build for React commit counts, release builds for frame and launch traces. Compare equivalent fixtures before and after 20 and 50 navigation cycles, then logout. Record remote-tool limitations.

## 16. Remaining approvals

One approval covering artifact access, allowed uploads, signing, staging accounts, provider and budget is needed for the selected cloud path. An existing APK avoids source upload and remote build. Further dependency changes and native package removal still require separate approval. No personal device required.

## 17. Frontend readiness

Ready for controlled native verification. 21 findings verified locally, ten fixed with verification pending, three backend-dependent and Q10 deferred. No emulator or remote-device verification claimed.

## 18. Release restrictions

Hold production until workspace authorization and targeting are resolved and verified. Require native account isolation, route and interaction acceptance, clean release checkout, reproducible tooling and release performance evidence. Do not assume complete capped data or stable identity for missing server fields.
