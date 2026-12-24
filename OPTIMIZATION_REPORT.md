# StoryOnMobile optimization report

24 December 2026 · Mobile changes only · [35-finding tracker](OPTIMIZATION_TRACKER.md) · [Original audit](PRODUCTION_AUDIT.md)

## 1. Executive summary

**Hold production release.** The mobile work covers all seven implementation phases. Of 35 findings, 21 are verified locally, ten have fixes pending further verification, three require backend changes and one is deferred. No live StoryOn API calls, backend edits, runtime dependency changes, commits or deployment were made.

The highest-confidence gains are 11 to 2 calls per notification, 13 to 3 per comment, and a much cheaper repeated-deadline projection. Host rendering tails increased in the all-row mock. Native scrolling remains unmeasured. The critical server workspace mismatch is open.

## Final mobile pass

[Final production readiness](FINAL_PRODUCTION_READINESS.md) details experiments, native setup, dependency pins and outstanding approvals. The historical sections below compare the original audit with phase 7. This additional comparison uses the clean branch immediately before the final pass.

| Local check | Before | After |
| --- | ---: | ---: |
| Tests passed | 87 | 105 |
| Source files / lines | 50 / 3238 | 50 / 3307 |
| Android Hermes bytes | 2718993 | 2723185 |
| iOS Hermes bytes | 2731393 | 2735628 |
| Runtime / dev packages | 15 / 2 | 15 / 8 |
| Notification / comment / status calls | 2 / 3 / 11 | 2 / 3 / 11 |

Lint, typecheck, offline Expo checks, Android and iOS exports and whitespace checks passed. The exports used a synthetic origin. Host milliseconds below use median / p95 for unchanged fixtures. Small samples and host timing vary. No mounted React profile or native testing was available.

| Operation | Before | After | Repeat |
| --- | --- | --- | --- |
| summary100 | 0.0736 / 0.2824 | 0.0736 / 0.4455 | 0.0694 / 0.2945 |
| undated100 | 0.0449 / 0.09 | 0.0453 / 0.1029 | 0.0447 / 0.0816 |
| group100 | 0.0156 / 0.0694 | 0.0155 / 0.0227 | 0.0156 / 0.0272 |
| key100 | 0.0021 / 0.0086 | 0.0022 / 0.018 | 0.0021 / 0.0312 |
| Home100 | 6.3205 / 44.5923 | 3.2344 / 33.0992 | 4.271 / 37.0108 |
| Team100 | 4.4052 / 5.7048 | 2.0494 / 2.6958 | 1.9047 / 3.0964 |
| summary1000 | 1.0679 / 1.8731 | 0.4534 / 0.7492 | 0.4734 / 0.8112 |
| undated1000 | 1.294 / 3.3358 | 0.4765 / 0.6933 | 0.4748 / 0.6205 |
| group1000 | 0.3645 / 0.8148 | 0.1536 / 0.2285 | 0.1515 / 0.2239 |
| key1000 | 0.08 / 0.1218 | 0.0444 / 0.2415 | 0.0432 / 0.129 |
| Home1000 | 47.9665 / 434.2863 | 45.2781 / 291.2601 | 44.6519 / 293.198 |
| Team1000 | 49.9655 / 313.3011 | 42.4642 / 280.555 | 41.6833 / 288.276 |

The full-list development tail persists. Replaying identical output through mock host wrappers alone reproduced it. Removing the wrappers in a separate control reduced large p95 to 28.2661 / 23.0567 ms. Production-mode full-list p95 was 8.5882 / 9.187 ms. This isolates a harness effect. Native frame times remain unknown.

## 2. Mobile fixes

Local checks cover the behaviors listed in the tracker. Native acceptance remains separate.

| ID | Status | Implemented change |
| --- | --- | --- |
| A02 | Fixed but verification pending | Lock successful creates until return. Rebase edits typed during save, preserve clears and per-tab drafts. |
| A03 | Verified locally | Read only notifications or discussion after relevant writes. Retain data on recoverable read failures and retry reads only. |
| A04 | Verified locally | Classify malformed, lost and 5xx write replies. Never replay. |
| A05 | Verified locally | Separate read controller from write lock. Propagate signal and enforce 30 s request deadline. |
| A06 | Verified locally | Validate consumed types, numeric fields, labels, IDs and analytics rows. |
| A07 | Verified locally | Compare the initiating session even without an abort signal. |
| A10 | Verified locally | Separate failed-attempt backoff from success. Invalidate related Home counts after item reads. |
| A12 | Verified locally | Reject release HTTP and reserved hosts. Explicit development override. |
| P01 | Verified locally | Reuse labels and formatter per projection, include local day. |
| P02 | Verified locally | Reverse-index project membership by owner and scan members in order. Drop retained owner sets. |
| P04 | Verified locally | Skip blank text joins. Memoize options and grouped rows. |
| P05 | Verified locally | Memoize options, skip irrelevant inputs, use project ID set. |
| P06 | Fixed but verification pending | Preserve one partition. Poll only on edge, cancel on blur or background. |
| P07 | Fixed but verification pending | Reuse permissions and campaign props on unrelated updates. Keep toast updates local. |
| P08 | Fixed but verification pending | Abort on last close or provider disposal. Ignore stale owner cleanup. |
| P09 | Verified locally | Index keys and selected project IDs. Keep unique-name fallback. |
| P10 | Fixed but verification pending | Reuse month cells, index due dates without intermediate array and short-circuit event matches. |
| P11 | Verified locally | Stop after 4 quests, 3 relations or 5 linked items. |
| P12 | Fixed but verification pending | Skip closed animations and idle drag polling. Test existing day and toast cleanup. |
| Q01 | Fixed but verification pending | Darken muted text, raise touch dimensions, expose switch state and dismiss role. |
| Q02 | Verified locally | Keep wiki body intact. |
| Q03 | Verified locally | Show generic failed-link alert. |
| Q04 | Verified locally | Recently created work mirrors backend order. |
| Q05 | Verified locally | Moved retired date and field helpers into test scope. Removed unreferenced matches. |
| Q06 | Verified locally | Removed duplicate delete and description methods. Kept tested new-form defaults. |
| Q07 | Verified locally | Removed six unreferenced keys. |
| Q08 | Verified locally | Replaced stale links and explained reconciliation scope. |

## 3. Open and deferred findings

| ID | Status | Progress | Still required |
| --- | --- | --- | --- |
| A01 | Requires backend changes | Reviewed 3 SQL selectors. Proposed single target, role guard and version check. | Deployed isolation unknown |
| A08 | Fixed but verification pending | Bind callbacks to session, cancel on teardown, prioritize denied reads and clear on denied logout. | Native cookie storage unverified |
| A09 | Requires backend changes | Warn at caps. Keep confirmed IDs outside page on save. | Complete pagination requires backend support |
| A11 | Requires backend changes | Group projected tasks by project ID. Keep same-name records separate. | Read contract lacks assignee and planning project IDs |
| P03 | Fixed but verification pending | Window Projects, notifications, comments and subtasks. Keep one vertical owner and stable IDs. | Actual scroll, font scaling and focus |
| Q09 | Verified locally | Pinned six existing dev tools. Isolated install and all local checks passed. | Existing ESLint deprecation warning |
| Q10 | Deferred | Retain all three native packages pending approved build comparison. | Clean linked binaries required before removal |
| Q11 | Fixed but verification pending | Confirmed four tracked replacements and native route graph. Delay Back until the saved form is active. | Native URL dispatch and final release checkout pending |

The final pass started from clean sonu at 95860b2. The four replacement routes are tracked. Nothing was staged during this pass. A clean checkout of the eventual release revision remains untested.

## 4. Before-and-after time complexity

Expected Map and Set lookup costs assume ordinary keys. N items, P projects, M members, R matched rows, K project selections, J matching member-to-project links, D distinct nonempty deadlines, V mounted rows, Y upcoming items and L searchable characters. Costs exclude network latency. Fixed caps refer to the current backend.

| Operation | Before | After |
| --- | --- | --- |
| Summary plus avatars | O(N + P + PM) plus analytics | O(N + P + M + J) plus analytics. Duplicate names can increase J |
| Deadline formatting | Up to N locale formats | Up to D, one formatter per projection. Traversal remains linear |
| Group by project | O(RP) | O(R) projected or O(R + P) for unprojected inputs |
| Blank work search | O(N + L) | O(N) without joining row text |
| Editor choices | O(P + M + cycles + modules) per change | O(1) reuse if dependencies are stable. Required choice rendering remains linear |
| Initiative selection and validation | O(PK) | O(P + K) for IDs. Legacy name fallback can still scan |
| Project suffix collisions | O(P²) worst | O(P) expected |
| Board partition | Four linear filters per render | One O(N) partition per task version and constant lookup per lane |
| Day selection | O(N + Y log Y) | O(N) when task version and local day are stable |
| Bounded previews | O(N) | O(1) best, O(N) worst |
| Initial large list UI | All R row trees | Window of V rows, subject to native measurement |

## 5. Before-and-after space complexity

The time improvements use deliberate local storage. Deadline labels add O(D) temporary entries. Reverse owner links require O(N) temporary associations and no owner sets survive on the campaign results. Project validation adds O(P) IDs and initiative selection adds O(K). Grouping retains O(R) result rows. Board holds one O(N) partition until tasks change. First-match previews now allocate O(1) output for fixed caps instead of O(N) filtered intermediates. List data remains O(R) even with a smaller mounted window. Detailed per-finding costs are in the tracker.

## 6. API request counts

Measured with the same in-memory one-item service scenario as the audit. The mock returns a valid new comment with an ID. Counts represent service calls, without transport retries or actual network latency.

| Action | Audit | Final | Decision |
| --- | ---: | ---: | --- |
| Read one notification | 11 | 2 | Write and notification list only |
| Read all notifications | 11 by prior code path | 2 | Same two-call test for the wildcard |
| Comment | 13 | 3 | Write plus comments and subtasks |
| Change status without loaded detail | 11 | 11 | Preserve all server totals, dependencies and cascade safety |

Both notification regression tests failed before the new branch and passed afterward. A failed read after a confirmed write keeps the current authorized snapshot, blocks conflicting edits and permits read-only reconciliation. Session and authorization failures clear protected data. Requests have a 30-second deadline. Manual refresh bypasses failed-read throttling. Successful freshness is five minutes, with a separate 30-second automatic retry delay after failure. No automatic replay of uncertain mutations. These budgets require checking on real cellular networks.

## 7. Rendering and host performance

Matched audit methodology on Windows x64, Core i5-12450HX, Node v24.19.0, default environment, performance.now, five warmups, explicit GC before each series and 30 samples. Median uses positions 15 and 16. P95 uses position 29. The baseline was re-run before edits. Small uses 100 items, 10 projects and 20 members. Large uses 1,000 items, 500 projects and 500 members. Same fixture expansion, repeated 2027-01-01 date, blank-date control, colliding A keys and precomputed data for mocked React static markup as audit section 13. Times are milliseconds.

| Host operation | Before median | Final median | Before p95 | Final p95 |
| --- | --- | --- | --- | --- |
| summary100 | 4.356 | 0.0786 | 5.0643 | 0.3673 |
| no due100 | 0.0425 | 0.0449 | 0.1068 | 0.086 |
| project100 | 0.0261 | 0.0149 | 0.0557 | 0.0301 |
| collision100 | 0.005 | 0.002 | 0.1148 | 0.0064 |
| Home100 | 3.1532 | 3.387 | 27.3664 | 32.2793 |
| Team100 | 1.9539 | 1.8921 | 2.4117 | 2.6959 |
| summary1000 | 47.5173 | 0.4621 | 55.9494 | 0.9439 |
| no due1000 | 1.5189 | 0.4985 | 2.7726 | 0.7119 |
| project1000 | 1.7197 | 0.1636 | 2.1086 | 0.255 |
| collision1000 | 0.8191 | 0.0413 | 0.9647 | 0.1141 |
| Home1000 | 43.168 | 45.7218 | 48.2889 | 288.77 |
| Team1000 | 39.5317 | 41.255 | 44.3101 | 275.1742 |

**A measured limitation.** Full-list mock p95 worsened substantially for Home and Team. A repeat measured 290.5042 and 283.2568 ms respectively. Replacing the mock's extra fragment with a clone in memory did not eliminate the tail. The harness renders all 500 cards even when passed a FlatList. See the later wrapper controls above. It cannot show native scrolling or frame rate.

A separate diagnostic limited only the in-memory mock to the configured initial row counts. Large Home with three initial campaigns measured 1.9144 ms median and Team with five initial members 0.7139 ms. This models less work and is **not** a like-for-like speedup. Neither this nor the main benchmark supplies native render counts.

## 8. Memory management

Retained discussion data changes from all visited items to open detail owners. Multiple mounted views of one item share pending reads. Leaving the final owner aborts an outstanding read and releases its data. The release check scans the item array. A pushed editor keeps its detail owner. A single local-day timer replaces per-component polling and resets in the foreground. Toast fades stop on cleanup and repeated feedback no longer updates the main context. Read signals and timeout handlers are cleaned up.

After the host run, process RSS was 275193856 → 264863744 bytes and JS heap used was 83228568 → 104226600 bytes. These single samples include the compiler, garbage collection and mock HTML. No native heap or leak conclusion is supported.

## 9. Source lines

Source files remain at 50. Lines through the last nonblank line rose from 3,010 to 3,238 (+228). Validation, concurrency control, read-only recovery and virtualized list ownership account for added code. Historical functions moved into two helper files under tests/legacy. Existing historical tests remain. Attempts to remove new-form collection defaults failed the original independence test, so those defaults were restored.

## 10. Dependencies

Q09 follow-up. Six existing tools are now direct development dependencies. All 819 locked package versions and integrity hashes are unchanged. An isolated npm ci installed 779 packages. All 105 tests, lint, typecheck, offline Expo compatibility and both exports passed. Gesture Handler, Reanimated and Worklets remain installed until separate approved native-linkage and clean-build comparisons. No new framework, runtime library or native module.

## 11. Bundle comparison

Matched offline Expo SDK 58 release-mode exports, identical placeholder HTTPS origin, no dotenv loading, two workers, fresh temporary output directories. Final and baseline are Hermes bytecode sizes, excluding assets and native binaries.

| Platform | Phase 0 bytes | Final bytes | Change |
| --- | ---: | ---: | ---: |
| Android | 2,706,490 | 2,719,014 | +12,524 |
| iOS | 2,718,844 | 2,731,306 | +12,462 |

Both grew about 0.46%. The final Android bytecode no longer contains the inspected migration, timeline, custom field, duplicate description method or unused selected-role style markers. No APK, AAB, IPA or store download size was measured.

## 12. Test results

All eight checkpoints passed lint, checkJs typecheck, the complete automated suite, offline Expo compatibility check and Android and iOS exports. The [phase ledger](OPTIMIZATION_TRACKER.md) lists each bundle and test count. Baseline 66 tests, final 87, zero final failures or skips. Phase 3 checkJs diagnostics were fixed before advancing. Phase 7 retained the original editor default assertions. Git diff and whitespace checks were reviewed. The SDK checker explicitly warns that offline validation is limited. The later Q09 check included a fresh installation.

## 13. Backend-dependent work

See the [backend patch proposal and five regression cases](docs/BACKEND_CONTRACT.md#proposed-server-correction-for-a01). Reads choose the newest active membership while admin operations can choose an older privileged membership. Resolve one deterministic current workspace, authorize that row and reject stale contexts. Do not enable multi-workspace administrative rollout based on client checks.

Pagination and stable identity also need server input. Work items are capped at 1,000, discussions at 500. A newly returned row can be retained while open, but reopening may lose visibility outside the window. Same-name projects group separately by ID. Assignee filtering, avatars and planning link selection still depend on names where the server omits IDs.

## 14. Native acceptance via emulator or authorized lab

1. On Android and iOS with disposable staging users, register, force quit, reopen, explicitly log in, expire, change accounts, sign out and reopen. No protected rows may appear before login or after logout. Check cookie isolation and slow, failed and late responses. Test real release origin configuration.
2. Check cold and warm initial links and in-app navigation for the four named paths and historical paths such as /team, /item/WEB-1, /page/ID and /edit/items. Confirm preserved parameters, editor drafts, drawer close and Back behavior. The [Router rewrite rules](https://docs.expo.dev/router/reference/redirects/) warrant real native URL tests.
3. Profile large Team, campaigns and wiki lists using [React Native list guidance](https://reactnative.dev/docs/flatlist) and [Expo profiling tools](https://docs.expo.dev/debugging/tools/). Test pull-to-refresh, large text, TalkBack, VoiceOver, keyboard, Board drag and Move, edge scrolling, day rollover and calendar selection. Check short-screen headers and long card layouts.
4. Run matched release builds on the same emulator or authorized lab configuration. Compare startup, navigation, JS and UI frames, commit counts and retained memory after 20 and 50 item visits and logout. Investigate the host render tail before accepting a native performance claim. Measure installed and store sizes separately.

## 15. Production readiness

**Release remains blocked.** Correct and verify server targeting first. Confirm native account isolation, checkout completeness, actual deep links and device performance before rollout. All server changes, dependency changes, external writes, commits and deployments require separate authorization.
