# StoryOnMobile production audit

**24 December 2026 · Local working tree based on `552ad98` · Audit only**

[Complexity](#4-time-and-space-complexity-table) · [Issue index](#findings-at-a-glance) · [File review](#11-file-by-file-findings) · [Plan](#12-prioritized-optimization-plan) · [Measurements](#13-testing-and-benchmarking-requirements)

## 1. Executive summary

**Hold production rollout.** The local StoryOn backend chooses the newest active workspace for reads but can choose a different one for invitations and deletes. A person administering two workspaces can act on the wrong guild. Verify the deployed backend and resolve **A01** before enabling multi-workspace administration. This conclusion follows from the local query paths. No live administrative action was performed.

The best immediate mobile improvement is to reduce the work after a save. The service made **11 calls for one notification read** and **13 for one new comment** against an in-memory API. A failing follow-up read can replace every open screen with connection recovery. Make notification reconciliation the first small performance change after the correctness gates.

| Evidence | Result | What it establishes |
| --- | --- | --- |
| Offline checks | Lint and typecheck passed, 66 tests passed, zero failures and skips | Current local snapshot passes its automated checks |
| Release-mode exports | Android and iOS succeeded in Hermes and diagnostic JS modes | Bundling succeeds locally. Signing, installation and native behavior remain unverified |
| Static review | 50 application files, 3,010 source lines through the last nonblank line, 16 test and fixture files | All six route/layout entries and their dependencies were included |
| Findings | 1 Critical, 8 High, 15 Medium, 11 Low | Includes conditional production risks and test gaps. Severity expresses impact. Each entry describes the evidence |
| Device evidence | No instrumented phone was used | No phone FPS, startup, memory, latency, native cookie or release package claim |

**Read first** — A01, A03, A06 and A08 in section 11, the order of work in section 12 and the measurements in section 13. The report proposes changes only. No source, dependencies, lockfile, UI, backend or credentials were edited. All network-operation probes used mocks. Public documentation was consulted separately.

### Findings at a glance

| Finding | Severity | Area |
| --- | --- | --- |
| [A01](#finding-a01) | Critical | Admin writes can target another workspace |
| [A02](#finding-a02) | High | Drafts can overwrite newer work or disappear |
| [A03](#finding-a03) | High | A successful write triggers a full reload and can unmount open screens |
| [A04](#finding-a04) | High | An ambiguous create can lead to duplicate submissions |
| [A05](#finding-a05) | High | One slow request blocks unrelated work |
| [A06](#finding-a06) | High | Unchecked response fields can reach render code |
| [A07](#finding-a07) | High | Detail loads race with workspace replacement |
| [A08](#finding-a08) | High | Native session isolation needs a release test |
| [A09](#finding-a09) | High | Capped responses look complete and can hide a new comment |
| [A10](#finding-a10) | Medium | Refresh can mix different snapshots |
| [A11](#finding-a11) | Medium | Display names collapse distinct records |
| [A12](#finding-a12) | Medium | Release origin validation permits HTTP and placeholder deployments |
| [P01](#finding-p01) | Medium | Summary formats the same deadline repeatedly and can age past midnight |
| [P02](#finding-p02) | Medium | Campaign avatars scan all members for every project |
| [P03](#finding-p03) | Medium | Large lists eagerly build all cards and page bodies |
| [P04](#finding-p04) | Medium | Work list rebuilds search text, commands and grouped rows |
| [P05](#finding-p05) | Medium | The editor derives unused options on every keystroke |
| [P06](#finding-p06) | Medium | Board re-filters all items on each lane change |
| [P07](#finding-p07) | Medium | Provider updates reach unrelated consumers |
| [P08](#finding-p08) | Medium | Discussion history accumulates across item visits |
| [Q01](#finding-q01) | Medium | Completed titles and calendar labels have weak contrast |
| [Q02](#finding-q02) | Medium | Editor normalization can alter Markdown |
| [Q09](#finding-q09) | Medium | Build and test tooling is available transitively |
| [Q11](#finding-q11) | Medium | Four working routes are untracked |
| [P09](#finding-p09) | Low | Initiative validation and key generation repeatedly scan projects |
| [P10](#finding-p10) | Low | Upcoming work is sorted again on day selection |
| [P11](#finding-p11) | Low | Small previews allocate full filtered arrays |
| [P12](#finding-p12) | Low | Toast and day timers do work beyond the visible transition |
| [Q03](#finding-q03) | Low | A failed link tap has no feedback |
| [Q04](#finding-q04) | Low | Home labels creation order as activity |
| [Q05](#finding-q05) | Low | Production modules still export retired feature helpers |
| [Q06](#finding-q06) | Low | Duplicate service entry points and preview-era fields add maintenance |
| [Q07](#finding-q07) | Low | Six stylesheet entries have no matching consumer |
| [Q08](#finding-q08) | Low | Two documentation links are stale and Home coverage is overstated |
| [Q10](#finding-q10) | Low | Three native dependencies need a build-level usage check |

### Scope and evidence

- Read AGENTS.md and all seven local skills, including production-audit, code-review, performance-optimization, api-integration, react-native-development, ui-styling and web-to-native. Followed the actual Router entry and live service. Historical App.js, demo data and mobile.html paths mentioned in some skills are absent.
- The recursive filesystem pass counted 39,901 files before this report, excluding Git internals. It included ignored folders, 39,715 installed dependency files, 51 Expo cache files and 41 old export files. Application, config, test and asset review was combined with dependency manifest, resolution, size and bundle analysis. Generated files and third-party code were inventoried structurally. This is a review of project-owned code and resolved dependencies. Vendored implementations and Git history were outside the detailed source review.
- The initial tree had 30 modified, 12 deleted and 4 untracked paths. All 46 preceded this audit. Deleted preview files and old bracketed routes were excluded from the live graph. Current replacement routes are included. Q11 covers delivery risk.
- Babel analysis followed local imports and re-exports from the six route files, counted exports, functions, loop sites, effects and named style references, then cross-checked the Metro maps, menu dispatch, config rewrites, tests and static assets. Reviewed the local sibling router and relevant handlers read-only for contract evidence. The server currently deployed behind any configured origin may differ. No private origin or local credentials are reproduced.
- Existing snippets for 29 findings also occur in the baseline, including renamed paths. Exact excerpts for A05, A08, A10, P03, P08, Q11 differ from HEAD. Textual differences alone do not date a behavioral regression.

## 2. Current architecture assessment

`expo-router/entry` → `src/app/_layout.js` → fonts → WorkspaceProvider → stack → Home, section dispatcher, editor, item and page routes. The section route maps the drawer plus search onto feature screens. Screen handles the signed-out view, safe areas, keyboard, pull refresh, header and drawer. Services translate route-independent data through the REST catalogue, resource contracts, remote workspace and session layer. Server data lives in the provider. Forms and gestures mostly own their transient state.

**Retain the folder structure.** Routes, screens, components, services, pure helpers and styles are already separate. The graph contains 185 local import/re-export declarations, no detected source cycles, no orphaned source files and no explicit dynamic require/import calls in src. File count is a poor proxy for app weight. The default route exports and the menu lookup are entry points, even without an ordinary importing component.

The main coupling is in `src/workspace/Workspace.js:47-215` (state, identity, requests and feedback), `src/services/api/remoteWorkspace.js:35-87` (dispatch plus broad reconciliation) and `src/screens/management/Settings.js:43-188` (auth UI plus local styles). Start by sharing the two detail-merge paths and isolating specific invalidation rules. A new client hierarchy, state library, screen per drawer option or general-purpose cache would add work without addressing the confirmed failures.

## 3. Code quality assessment

| Area | Assessment | Decision |
| --- | --- | --- |
| Clarity and reuse | Named routes, shared forms, controls, panels and theme. Several compact JSX lines combine multiple conditions | Keep components that enforce accessibility, shadow geometry or routing. Extract only a repeated or independently tested decision |
| Data integrity | IDs are used for writes, field allowlists are explicit, role checks and destructive confirmations exist | Resolve workspace targeting, stale drafts, partial responses and identity ambiguity first |
| Complexity | Existing Map, Set, filter memo and stable item IDs are appropriate | Prioritize measured date work, repeated project searches and mounted rows. Retain simple scans of small fixed lists |
| Styling | Shared palette and Fredoka/MedievalSharp typography. Some literal colors and six idle style keys | Centralize repeated semantic colors where Q01 applies. Leave single-use geometry with its owner |
| Tests | Pure API and editor tests plus mocked render coverage | Keep tests. Add native and out-of-order scenarios, then reassess historical-only fixtures |
| Configuration | Expo SDK 58, JavaScript with checkJs, native targets only | No reason to migrate languages or replace navigation for this work |

## 4. Time and space complexity table

### How to read the estimates

Each cell uses **O(expression)**. A 1 means O(1) for that local operation. Typical values describe common data shapes, full scans or uniformly located matches where applicable. No user traffic distribution was measured. Best and worst refer to meaningful input cases, including early exits. Memo hits exclude recomputation. The tables group adjacent calls sharing one input and identify the actual function or rendering phase. Add delegated costs once, for example a toolbar action plus commit and its reload. There is no application-wide Big O.

- Space is peak additional storage beyond already-held inputs. It conservatively includes materialized arrays, returned projections and generated UI where indicated. A returned R-row result itself requires O(R) even if the traversal uses constant scratch. Native layout, asynchronous network waiting, framework internals and GC timing are outside the model. For rows marked keep, the post-review time and space stay as listed. Changes without a stated space difference retain the same bound.
- Map and Set use expected amortized constant operations with ordinary keys. Array find, some and every can stop early. Object spreads use a bounded schema unless field count or bytes are named. Character work is linear for typical strings. Substring matching is conservatively bounded by Lq, with q at least one for that bound. Regex worst cases are engine-sensitive possibilities. No adversarial timing claim is made.
- Sorting assumes a conventional comparison sort with linear best case on suitable input and O(n log n) typical and worst modeled costs, using at most O(n) working space. JavaScript does not promise a particular sort implementation. No live binary search or growing balanced-tree lookup warrants a separate O(log n) claim. Products such as RP, PM, PK and P² are the important superlinear paths when both inputs grow.
- **N** work items, **P** projects, **M** members, **C** cycles, **U** modules, **W** wiki pages, **A** analytics project rows, **Z** notifications, **H** comments or subtasks for one item, **Y** eligible upcoming tasks, **Dd** distinct deadlines, **J** member-to-project matches.
- **R** records processed or results in the indicated collection, **F** fields, rules or parameters, **K** selected IDs, **X** key collisions, **S** section, status or resource count in context, **Oc** choice count, **V** mounted elements or observing consumers, **D** retained subscriptions, **G** callbacks, **E** events, **T** ticks. Test-only rows redefine symbols locally when necessary.
- **B** serialized bytes processed, **L** relevant text length, **Lmax** maximum row text, **q** search-term length. **Σrender** and **Σcase** sum the individual operations below tests, **maxRender** and **peakCase** denote peak transient size. For fixed-schema numeric and date values the unit size is bounded.

The 120 operation groups below cover all identified collection and loop sites in src plus the relevant offline test paths. Complexity estimates describe the current implementation unless the last column specifies a proposed change.

### Routes, styles, helpers and state

| Location | Operation | Best | Typical | Worst | Space | Bottleneck, recommendation and resulting cost |
| --- | --- | --- | --- | --- | --- | --- |
| `src/app/index.js:21,33,35,40–41` | Home, current cycle, active campaigns, quests, latest | N+P | N+P+C | N+P+C | N+P | Four quests need no full filter. P11 gives best 1 and worst N with 1 space for this preview. Keep O(P) campaign data, window UI via P03. Latest is bounded. |
| `src/app/index.js:22–23` | completeQuest | 1 | 1 | 1 | 1 | Delegates to save. Keep one guarded mutation. See A03 for request cost. |
| `src/app/workspaceSection.js:12–22` | WorkspaceSection lookup | S | S | S | S | Fixed section array copied before find makes total linear even on first match. For a growing menu precompute slug to screen once, expected 1 lookup and S stored. No need at 15 options. |
| `src/app/_layout.js:13–20` | Layout, font gate | 1 | 1 | 1 | 1 | Five static font bindings. Asset I/O scales with font bytes and gates session startup. Measure cold startup before altering sequence. Keep fixed work. |
| `src/navigation/menu.js:2–8` | groups flatten and slug | S+L | S+L | S+L | S+L | Initialization flatten once, slug scans one label of L characters per call. Keep. |
| `src/navigation/navigation.js:6–15` | go, openItem, openPage, edit, back | 1 | S | S | S | Home early exit. Other section checks copy a small list. Detail pushes and back are 1 locally plus parameter bytes. Keep Back behavior, measure retention against stack depth. |
| `src/styles/dashboard.js:5–132` | dashboard style definitions | 1 | 1 | 1 | 1 | Fixed module initialization. Q07 removes unused keys only. |
| `src/styles/shell.js:5–113` | shell style definitions, boxStyles | 1 | 1 | 1 | 1 | Fixed geometry objects per box, aggregate O(V) for V mounted boxes. Reduce mounts before caching dynamic geometry. |
| `src/styles/theme.js:2–28` | colors, fonts, priorityBg, stackColors | 1 | 1 | 1 | 1 | Static table reads. Keep dynamic color keys. |
| `src/styles/ui.js:6–34` | ui styles | 1 | 1 | 1 | 1 | Shared fixed definitions, no data traversal. |
| `src/utils/editor.js:17–30` | editorOptions | P+M+C+U | P+M+C+U | P+M+C+U | P+M+C+U | Unconditional option scans dominate project find. P05 reduces unused kinds to 1, needed lists remain linear. Cache stable inputs only. |
| `src/utils/editor.js:33–46` | initialEditorValues | 1 | P+L | P+L | 1+L | Editing joins L label characters. New records eagerly find a project even for other kinds. Initialize only that kind, O(1) for unrelated kinds, O(P) item selection. |
| `src/utils/editor.js:49–65` | invalid, editableFields, prepareEditorValues copy | 1 | F | F | F | F editable fields, fixed by form. Keep field allowlists, avoid repeated editableFields construction for the same kind. |
| `src/utils/editor.js:65–93` | prepareEditorValues normalize, validate and split | F | F+L | F+L | F+L | Entries materialized even on error. L total text, estimate and date checks bounded for valid values. Preserve body bytes per Q02. Same order. |
| `src/utils/editor.js:94–97` | prepareEditorValues initiative links | K | K+KP | K+KP | K | Set dedup then nested some. P09 ID Set gives P+K time and space. Early rejection remains. |
| `src/utils/editor.js:98–104` | prepareEditorValues project key | P+L | L+P(1+X) | L+P² | L | X occupied candidates before first free key, X≤P. No distribution assumed. Set gives P+L expected time and P+L storage including name cleanup. |
| `src/utils/markdown.js:1–10` | formatMarkdown | L | L | L | L | Reconstruct a string of L characters. Keep range clamping. Cost assumes flat strings. |
| `src/utils/markdown.js:12–20` | inlineMarkdown | L | L typical | L² possible | L | Split, filter, token parsing. Repeated unmatched open link delimiters may rescan long suffixes depending on engine. For measured long-line stalls use a one-pass tokenizer, L time and space. Unmeasured upper-bound concern. |
| `src/utils/markdown.js:23–31` | markdownBlocks | L | L | L | L | Line split, replace and push are linear across text. Keep. Window whole pages per P03. |
| `src/utils/planningDates.js:5–24,42–66` | validDate, dayNumber, dayString, planningDateError, planningRange, planningDateLabel, cycleCountdown | 1 | 1 | 1 | 1 | Fixed ISO fields and ≤2 checks. Old free-text label copying adds L. Preserve UTC calendar arithmetic and local deadline semantics. |
| `src/utils/planningDates.js:26–40` | explicitDate, migratePlanningDates | 1 | L | L | 1+L | Historical parsing scans date text. Retain in historical tests per Q05. No current screen cost. |
| `src/utils/planningDates.js:68–76` | planningEvents, eventsOnDay | E | E | E | E | E input records. flatMap historical only. Filtering for a yes/no marker could use some with 1 best, E worst and 1 space. Live events prop defaults empty. |
| `src/utils/planningDates.js:78–94` | timelineLayout | R+T | R+T | R+T | R+T | Historical records R and tick count T bounded by canvas scale. Filters, extrema and projections are linear. Reduce extrema without spread only if restored. Same order. |
| `src/utils/workFeatures.js:1–8` | applicableFields, fieldOptions | F+L | F+L | F+L | F+L | Historical field definitions and option text. Release choices add linear release count. Keep out of runtime via Q05. |
| `src/utils/workFeatures.js:10–21` | validateCustomValues | F | F+Σoptions | F+Σoptions | F+maxOptions | Historical. Includes field selection plus option enumeration for visited fields. Add field text length. Pre-index only for repeated validations, F lookups after preparation. |
| `src/utils/workFeatures.js:24–32` | groupedWork, None or status or assignee | R | R | R | R | R matching tasks. Bucket flatten visits each task once. None also wraps R rows. Keep readability, reuse result across unrelated renders. |
| `src/utils/workFeatures.js:24–32` | groupedWork, Project | R | R+RP | R+RP | R | Find inside loop. Use task.projectName and task.project as ID. A11 and P04 yield R time and space. |
| `src/utils/workFeatures.js:35–44` | searchCommands | S+P+W+L | S+P+W+L | S+P+W+Lq | S+P+W+L | W wiki pages. L total command characters, q query length. Build command labels when source changes, then scan L typical per search. Empty query can take first eight in 1 after setup. |
| `src/utils/workFeatures.js:47–57` | dropLane | 1 | 1 | 1 | 1 | Arithmetic, boundary and gutter checks. Keep. |
| `src/workspace/hooks.js:4–16` | useToday, useToast | 1 | 1 | 1 | 1 | Per timer tick or notification. D retained subscriptions can yield O(D) callbacks. P12 targets one focused clock. See P07 for consumers. |
| `src/workspace/model.js:4–15` | dateKey, dueLabel | 1 | 1 | 1 | 1 | Three integers and fixed date sizes. Intl can have high constant cost. P01 limits expensive calls to unique deadlines. |
| `src/workspace/model.js:18–34,45` | summarize groups, tasks and analytics index | P+N+A | P+N+A | P+N+A | P+N+A | A analytics projects. Map and Set already fit. Excludes avatar phase. P01 keeps traversal linear and changes N possible locale calls to at most Dd distinct dates. |
| `src/workspace/model.js:35–44` | summarize campaign avatars | P+PM | P+PM | P+PM | M+P | Per-project filter before slice. Output also retains up to N unique owner links. P02 gives P+M+N+J expected time and P+N extra storage, J matched owner links including duplicate names. |
| `src/workspace/model.js:48–57` | matches | 1 | F(P+L) | F(P+Lq) | L | Unused evaluator. F rules, L characters per field. Short circuits. If revived index project IDs once, O(P+FL) typical time. Q05. |
| `src/workspace/model.js:59–63` | transition, planningLinks | 1 | 1 | 1 | 1 | Small fixed objects. No global undo queue. Keep transition tests. |
| `src/workspace/session.js:5–25` | configureWorkspace, restoreSession | 1 | B | B | B | Origin parse adds its length. Expired session stops after user check. Valid session adds all selected response bytes B. Keep account check, consider deferred lists after A03. |
| `src/workspace/session.js:29–46` | commitLatest, workspaceErrorMessage | 1 | 1 | 1 | 1 | Assignment after delegated commit, fixed status switch. A07 adds bounded session and per-item sequence checks. |
| `src/workspace/Workspace.js:18–45,64–90` | WorkspaceProvider, ConnectionError.check, clearSession, restore and providers effects | 1 | B | B | B | Setup, clear and flags fixed. Transport and restore costs below. Keep stale guards, cancel superseded reads per A05. |
| `src/workspace/Workspace.js:47–62,210–215` | ConnectedWorkspace, useWorkspace, provider update | 1 | M+V | M+V | 1 local | Cached summary hit plus permissions and V subscribed consumers, excluding their bodies. At cache miss add summarize cost. P07 can isolate toast updates to 1 host. |
| `src/workspace/Workspace.js:92–124,204` | save, remove | 1 | M+B+N | M+B+N | B+N | Guard short circuits. Admin checks scan M. Add delegated mutation-specific work below. A03 restricts simple read acknowledgement to affected resources. |
| `src/workspace/Workspace.js:127–139` | loadItemDetails | 1 | N+B | N+B | N+B | Membership some then map recreates entire list plus response. A07 prevents obsolete commits. Kept immutable merge is still linear. |
| `src/workspace/Workspace.js:141–168` | refresh and cached detail merge | 1 | B+N | B+N | B+N | Skip fresh or busy. If items arrive, build Map of old and map new. With N old plus new counts this is linear. Share merge with commit and bound retained details via P08. |
| `src/workspace/Workspace.js:170–209` | reload, authenticate, signOut, signInGoogle | 1 | B | B | B | Busy checks constant. Login schedules restore separately. Web-only branch excluded on target platforms. Keep explicit sign-in. |
| `src/app/edit/createOrEditRecord.js:15–32,43–56` | CreateOrEditRecord, EditorForm, change | P+M+C+U+F | R+P+M+C+U+F | R+P+M+C+U+F | P+M+C+U+F | Find scans R resource rows and project filter runs before rendering options. Add O(Oc) mounted choices. P05 reduces unrelated typing to field work if stable derivations are reused. |
| `src/app/edit/createOrEditRecord.js:34–40,57–61` | submit, initiative selection and toggle | P | P+PK | P+PK | P+K | P includes checks into K selected IDs. Toggle copies K. Set brings render to P+K with K extra storage. Add prepareEditorValues and save for submit. |
| `src/app/item/workItemDetails.js:13–35` | WorkItemDetails, ItemDetail lookup and effect | 1 | N | N | 1 | Lookup repeated during typing. Add loadItemDetails once per effect. Use latest item for dirty edits per A02. Index only if profiling proves repeated scans costly. |
| `src/app/item/workItemDetails.js:37–45,66–74` | update, add, completion count, toggle, discussion | 1 | H+L | H+L | H+L | H rows in active sublist. Filter then map, add copies H, toggle maps H on press only. Send explicit ID or new text to service for O(1) row selection plus body size. Window UI per P03. |
| `src/app/item/workItemDetails.js:55–64,77–82` | ItemDetail project, planning labels, relations | 1 | N+P+C+U+L | N+P+C+U+L | N+L | Separate tabs. Overview finds project and optional links, joins labels. Relations scans N for three. P11 short-circuits to constant space, worst N time. |
| `src/app/page/wikiPageDetails.js:10–23` | WikiPageDetails lookup and delete | 1 | W | W | 1 | Add Markdown cost for selected body. Delete action delegates to save. Retain ID lookup unless measured. |

### Components and screens

| Location | Operation | Best | Typical | Worst | Space | Bottleneck, recommendation and resulting cost |
| --- | --- | --- | --- | --- | --- | --- |
| `src/components/common/Controls.js:6–19,35–55` | Button, Field, Toggle, Progress, Tile | 1 | 1 | 1 | 1 | Fixed host structure per call. Validate incoming text and percentages via A06. No new abstraction. |
| `src/components/common/Controls.js:22–32` | Choices | Oc | Oc | Oc | Oc UI | Mounts Oc options. Keep small enums. Window large datasets per P05, O(V) mounted choices after filtering. |
| `src/components/common/DeleteButton.js:6–23` | DeleteButton, confirm | 1 | 1 | 1 | 1 | Small role guard and Alert. Delegates to remove. Verify A01. |
| `src/components/common/IconButton.js:6–19` | IconButton | 1 | 1 | 1 | 1 | Label and one wrapper. Keep accessibility. |
| `src/components/common/NeoBox.js:13–55` | NeoBox | 1 | 1 | 1 | 1 | boxStyles fixed allocations. Keep hard shadow. Reduce repeated mounts via P03. |
| `src/components/common/Panel.js:7–24` | Panel | 1 | 1 | 1 | 1 | Shared shell. Child costs counted separately. |
| `src/components/common/Toast.js:8–26` | Toast effect | 1 | 1 | 1 | 1 | Timer and fades per message. P12 retains constant work with explicit stop. |
| `src/components/dashboard/HomePanels.js:10–18,40–65` | Welcome, QuestsPanel, complete | 1 | 1 | 1 | 1 | Weekday format and at most four QuestRow children. Keep guarded completion and rollover per P01. |
| `src/components/dashboard/HomePanels.js:21–35` | CampaignsPanel | P | P | P | P UI | Maps every active project. P03 targets V mounted cards and O(V) UI memory with underlying O(P) data. |
| `src/components/dashboard/MembersPanel.js:8–51,56–69` | MemberCard, AddButton, MembersPanel | 1 | M | M | M UI | Home shows three. Full Team renders M cards with at most three role buttons each. P03 changes mounts to V. |
| `src/components/dashboard/StatsRow.js:7–29` | StatCard, StatsRow | 1 | 1 | 1 | 1 | Exactly three cards. Preserve server totals. |
| `src/components/editor/Markdown.js:6–15` | Markdown | L | L typical | L² possible | L | Characters across blocks and parts. Include inline parser caveat. Window document rows before optimizing individual spans. |
| `src/components/editor/MarkdownEditor.js:8–22` | MarkdownEditor, format | 1 | L | L² possible | L | Seven controls fixed. Formatting copies text, optional preview adds Markdown per change. Preserve selection and content. Reuse preview on selection-only changes if measured. |
| `src/components/layout/Drawer.js:11–45,78–84` | NavItem, Drawer, logout | 1 | S | S | S UI | Hidden early return after hooks. Visible groups contain S total destinations, not S². Keep native driver and stop handler. P12. |
| `src/components/layout/Header.js:10–26,64–69` | Hamburger, Header | 1 | 1 | 1 | 1 | Three bars and three avatars maximum. Keep fixed-size index keys for stateless slots. |
| `src/components/layout/Screen.js:13–45` | Screen, update and finishNavigation | 1 | Z | Z | 1 | Z notifications scanned with some. One focused listener. Keep early exit and subscription cleanup. Add child and refresh costs separately. |
| `src/components/planning/CalendarPanel.js:11–42,55–107` | WeekGrid, ArrowButton, sameDay, CalendarPanel, shift, cells | 1 | 1+42E | 1+42E | 1+E | 7 headers and 42 positions. E zero in live callers. For interval input use some to avoid allocating event arrays. No need for calendar indexing today. |
| `src/components/planning/CalendarPanel.js:45–54` | CalendarContent deadlines | 1 | N | N | N | Set creation on items change or remount. Stable inputs cost 1. P10 avoids unnecessary remount. Keep Set. |
| `src/components/planning/CycleSummary.js:7–19` | CycleSummary | 1 | N | N | N | No items on Home. When cycle and items exist scan all, then show at most five. P11 yields worst N time and constant extra memory. |
| `src/components/planning/PlanningRecord.js:8–24` | PlanningRecord | 1 | 1 | 1 | 1 | Up to four metadata fields and fixed date math. Add string length for unbounded labels. Keep. |
| `src/components/work/ProjectCard.js:7–41` | ProjectCard | 1 | 1 | 1 | 1 | At most three projected avatars. Unbounded descriptions add native layout cost. Window by campaign. |
| `src/components/work/TaskRow.js:7–34,37–50` | QuestRow, TaskRow | 1 | 1+L | 1+L | 1+L | Fixed metadata segments and variable label text. Avoid duplicated locale calls per P01. Retain accessible completion and detail taps. |
| `src/screens/management/Operations.js:8–19` | Notifications | Z | Z | Z | Z | Filter and map. Server currently caps Z at 100. A03 reduces network cost. Window if device traces justify. |
| `src/screens/management/Settings.js:12–41,43–63,94–124` | Account, logout, AuthField, AuthScreen, switchMode, openGoogle | 1 | 1 | 1 | 1 | Two tabs, fixed form. Include network bytes for calls. No reason to memoize these controls. |
| `src/screens/management/Settings.js:64–92` | submit validation | 1 | L typical | L² possible | L | Code-point spread repeated. Input regex may rescan long invalid email tails. Count code points once and share email validation with Team if changed. Simple delimiter scan yields L worst. Password creation bounds stay 12–128. |
| `src/screens/management/Team.js:9–35` | Team, add, removeMember | 1 | M×L | M×L | L | Lowercase and scan email strings of at most L. Normalize input once. Retain scan for rare submissions. Server resolves duplicates outside the loaded list. |
| `src/screens/management/Team.js:37–61` | AddMemberModal, submit | 1 | L typical | L² possible | L | Same email pattern as auth plus fixed role set. Avoid speculative caches. Keep submit guard. |
| `src/screens/planning/Planning.js:18–28` | Plan | R | R+C | R+C | R UI | R selected planning rows. Add CycleSummary when relevant. P03 targets V mounted rows. Keep explicit empty state. |
| `src/screens/planning/Planning.js:31–50` | Calendar, CalendarContent selected tasks and upcoming sort | N | N+Y log Y | N+Y log Y | N+Y | Y eligible deadlines. Sorting model below. P10 reduces subsequent day changes to N and stable top five to N if justified, plus selected UI output. |
| `src/screens/planning/Planning.js:56–66` | Pages | W+L | W+L | W+L² possible | W+L | L sum of bodies. Per-page Markdown work compounds. P03 uses V visible pages plus their text, preserving full underlying data. |
| `src/screens/planning/Planning.js:70–85` | Analytics | 1 | A | A | A UI | A project metrics. Keep server calculations. A06 validates data, P03 can window V rows. |
| `src/screens/work/Board.js:13–34,50–55` | BoardCard, move | 1 | 1 | 1 | 1 | Fixed status choices and press guard. Delegated write cost per A03. |
| `src/screens/work/Board.js:57–106` | highlight, track, start, cancel, finish | 1 | 1 | 1 | 1 | Constant work per event or interval. A gesture with G callbacks costs G plus target-change renders. Keep responder cancellation and 32 ms edge timer cleanup. |
| `src/screens/work/Board.js:107–136` | Board lane partition and lists | SN | SN | SN | N+S | Here S is four statuses. P06 gives N+S on changed tasks, S on other renders before row work. Add V mounted rows. |
| `src/screens/work/Work.js:14–26` | Projects | P | P | P | P UI | P cards plus admin controls. P03 reduces initial mounts to V. |
| `src/screens/work/Work.js:30–47` | WorkList, WorkListContent filtering | 1 | N+L | N+Lq | R+Lmax | Memo hit 1. L total joined candidate characters, Lmax maximum row length. P04 makes empty search N without per-row text allocation. Normalization index would add L retained. |
| `src/screens/work/Work.js:49–77` | WorkListContent header, run, rows | 1+R | R+P+W+L | R+RP+P+W+Lq | R+P+W+L | Conservative union of exclusive modes. Search has no project grouping. Add mounted rows. P04 uses R grouping and V mounted matches. run dispatch 1 plus navigation. |

### Services and API mapping

| Location | Operation | Best | Typical | Worst | Space | Bottleneck, recommendation and resulting cost |
| --- | --- | --- | --- | --- | --- | --- |
| `src/services/api/account.js:1–4` | canManageWorkspace | 1 | M | M | 1 | Active user some, two roles. Pre-index only if reused across many lookups. Keep defensive check. |
| `src/services/api/account.js:6–20` | accountErrorMessage, createAccountService and methods | 1 | 1 | 1 | 1 | Fixed branches and delegation. Add request and JSON work below. |
| `src/services/api/client.js:4–22` | request | 1 | B | B | B | Encode request, decode JSON. Empty responses cheap. A05 limits pending time. A06 checks avoid invalid downstream values. Linear bytes unavoidable. |
| `src/services/api/client.js:24–45` | endpointPath, createBackendClient, call | F+L | F+L | F+L | F+L | Route replacement, filtering, encoding and joining query strings. Fixed current routes, bounded params. Keep guards and add A12 release check. |
| `src/services/api/endpoints.js:2–45` | endpoints | 1 | 1 | 1 | 1 | 42 static descriptors, expected constant property access. No generated abstraction needed. |
| `src/services/api/remoteWorkspace.js:3–18,28–34` | emptyWorkspace, createRemoteWorkspace, loadWorkspace | B+S | B+S | B+S | B+S | Here S is 10 resources. Parallel mapping and two small pass-through arrays. Payload and slowest request dominate. A03 limits reload scope. |
| `src/services/api/remoteWorkspace.js:19–27` | refreshScreen | S | S+B | S+B | S+B | S keys in screen. filter, forEach and two maps bounded at six. No need to fuse. A10 separates success and retry state. |
| `src/services/api/remoteWorkspace.js:35–43,58–68` | commit dispatch, deletion, update filtering | 1 | N+F | N+F | F | Item lookup precedes operations even when unnecessary. Field entries and allowlist scans small. Move lookup into discussion-specific branch. Typical status dispatch 1 before I/O. |
| `src/services/api/remoteWorkspace.js:44–57` | commit comment or subtask diff | 1 | H | H | H | Append slice only copies added tail. Toggle builds index and filter. Passing validated operation and ID yields 1 local dispatch while retaining response checks. See A09. |
| `src/services/api/remoteWorkspace.js:69–87` | commit post-write reconciliation | B+N | B+N | B+N | B+N | Full successful list reload and old-item Map, plus optional two reads. A03 reduces notification reconciliation to Z and its bytes. A07 and P08 share safe detail merge. |
| `src/services/api/resourceContracts.js:2–26` | reference, createPayload, project, member, dates | 1 | P+M+KP+L | P+M+KP+L | P+M+K+L | Per-reference some then possible filter. Worst initiative K project lookups. P09 indexes IDs and tracks ambiguity for name fallback giving P+M+K+L when needed. |
| `src/services/api/resourceContracts.js:31–50` | displayTime, fromApi | 1 | 1 | L | 1+L | Fixed wire timestamps assumed for average. Copy bounded record fields and transform text. A06 adds linear validation in consumed labels. Avoid speculative caches. |
| `src/services/api/resourceContracts.js:53–67,74–85` | createResourceService, list, create, analytics, itemDetails | 1 | R+B | R+B | R+B | R rows or H details. map each once. Analytics checks five numbers now. Validate A projects as well, O(A) plus JSON. Add createPayload for creates. |
| `src/services/api/resourceContracts.js:68–73,86–88` | updateDescription, moveItem, deleteItem, deleteMember, updatePage, readNotification, addComment, addSubtask, toggleSubtask | 1 | 1 | 1 | 1 | Fixed dispatch plus serialized bytes. Q06 consolidates duplicates. Keep documented endpoint names. |

### Offline checks and retired paths

These operations execute in tests only. Harness case counts are fixed today. The scale estimates describe larger fixtures. Babel transformation, test runner and storage engine internals are outside the scope.

| Location | Operation | Best | Typical | Worst | Space | Bottleneck, recommendation and resulting cost |
| --- | --- | --- | --- | --- | --- | --- |
| `tests/api/apiWorkspace.test.js:14,26–38,67,172` | API workspace cases and validation vectors | R+B | R+B | R+B | R+B | Test-only fixture and response walks, R trial values over fixed test cases. Keep. |
| `tests/api/backend.test.js:10–25,60` | route catalogue parity | B+R | B+R log R | B+R log R | R+B | Read local Rust router if present, normalize 42 routes and sort for equality. Keep determinism. |
| `tests/api/remoteWorkspace.test.js:1–93` | mocked remote reads, refresh and mutation matrix | R+B | R+B | R+B | B+R | R scenarios with fixture bytes B across calls. Verify request counts explicitly per A03. |
| `tests/components/editor.test.js:1–95` | editor cases | F+L | F+L | F+L | F+L | Fixed assertion vectors plus underlying editor work. Add Q02 round trip. |
| `tests/components/render.test.cjs:20–59,80–91,118–151,215–217,286–298,341–353` | render, reset, module transform and scenario loops | B+Σrender | B+Σrender | B+Σrender | B+maxRender | B includes source and retained module code. Babel internals excluded. Full row mocks cost all rows. Keep as smoke tests. Q09. |
| `tests/fixtures/storyon-routes.json:1–44` | route fixture load | B | B | B | B | JSON parse once. Keep as offline fallback. |
| `tests/fixtures/workspace.js:2–35` | workspaceFixture, legacyWorkspace | N+P+C+U | N+P+C+U | N+P+C+U | N+P+C+U | Fixed small inputs, no runtime. Keep isolated. |
| `tests/legacy/parity.test.js:1–85` | legacy parity cases | Σcase | Σcase | Σcase | peakCase | Calls helpers below on fixed examples. Retain if compatibility matters. |
| `tests/legacy/publishing.js:1–3` | publicPageUrl | L | L | L | L | Fixture string encoding only. |
| `tests/legacy/reporting.js:4–42` | reportRangeError, analytics | E+T | E+T+K(N+C+E)+Σh log h | E+T+K(N+C+E)+E log E | E+T+K | Historical E events, T≤366 days, K completed items, h per-item completion count. Sort costs sum over disjoint item lists. If revived, index IDs and first completion in one pass, N+C+E+T time and space. |
| `tests/legacy/reporting.js:45–61` | weeklyEffort | G | G(N+P)+R log R | G(N+P)+R log R | R | G logs, R groups. Pre-index items and projects for G+N+P+R log R if restored. Keep chronological sort. |
| `tests/legacy/reporting.js:64–69` | initiativeScope | K+P+N | K+P+N | K+P+N | K+P+N | Set and linear passes. No change. |
| `tests/legacy/reporting.js:72–81` | filterAudit | R | R+L | R+Lq | R+Lmax | Normalize query once if restored. Same order. |
| `tests/legacy/transfers.js:2–27` | exportRows, xml, csv, exportDocument | N+B | N+NP+B | N+NP+B | B+N | B output bytes. Index projects and skip exportRows on JSON to reach N+P+B. Test-only. |
| `tests/legacy/transfers.js:35–44` | reviewImport | RF+L | RF+L | RF+L | RF+L | R samples by F mappings, label text L. Pre-filter mappings once if reused. Same required result size. |
| `tests/legacy/workspaceSchema.js:12–23` | validateWorkspace | 1 | 1 | 1 | 1 | Fixed collection names and versions, container validation only. Settings name adds L. Keep. |
| `tests/legacy/workspaceStorage.js:11–62` | migrateWorkspace, addPlanningLinks, addPlanningDates, backupOnce, storage load and commit | 1 | B | B | B | Current object migration returns immediately. Serialized snapshots and older records are linear. Storage latency excluded. |
| `tests/legacy/workspaceValidation.test.js:8–25` | legacy schema failure matrix | R | R | R | 1 per trial | Constant-size examples, R cases. Retain historical tests by owner choice. |
| `tests/utils/planningDates.test.js:7–68` | date and timeline scenarios | R+T | R+T | R+T | R+T | Fixed test vectors plus helper costs. Q05 distinguishes current date tests. |
| `tests/utils/workFeatures.test.js:11–26` | grouping and drop tests | N | NP+N | NP+N | N | Fixed group choices, project lookup dominates. A11 and P04 yield N. Keep boundary cases. |

## 5. Dead code inventory

| Classification | Evidence | Recommendation |
| --- | --- | --- |
| No live consumer found | `src/workspace/model.js:48-57` matches, `src/services/api/resourceContracts.js:68` updateDescription | Q05 and Q06. Neither has a discovered external caller in src or tests. Review old imports before removal |
| Historical helpers in runtime modules | `src/utils/workFeatures.js:1-22` custom field validation. `src/utils/planningDates.js:26-40,68-74,78-94` migration, planningEvents and timelineLayout | Q05. Referenced by tests, with internal calls between helpers. Keep the live validation, countdown, eventsOnDay and date arithmetic |
| Service duplication | `src/services/api/resourceContracts.js:70-71` deleteItem and deleteMember wrappers are exercised directly in `tests/api/backend.test.js:86-88` | Q06. The live delete dispatch uses endpoint names dynamically. Removing endpoints would break it |
| Conditional compatibility | `src/app/item/workItemDetails.js:20-25,59-61`, `src/components/planning/CycleSummary.js:8-18`, `src/screens/work/Work.js:78`, `src/workspace/session.js:35-45` | Remote is true in the configured app, compact is absent, local storage feedback has no current save path, and per-item planning IDs are missing from current reads. Keep shared contract branches until coverage or the API changes |
| Native-inactive feature | `src/workspace/Workspace.js:85-90,205-209`, `src/screens/management/Settings.js:94-100,152` | Native Google is intentionally unavailable. Do not enable without a documented callback and cookie handoff. Keep web and endpoint references distinct from native usage |
| Styles | `src/styles/dashboard.js:48` and `src/styles/shell.js:7,13-17` | Q07. Six unused keys among 219 named StyleSheet properties. Local Board and auth style names were cross-checked too |
| Typical false positives | request, endpointPath, createPayload, fromApi, rangeResources, dayNumber and dayString | Used internally, by tests, or both. Lack of an external src import does not establish dead code |
| Tests and fixtures | Seven files under `tests/legacy/` describe old snapshots, exports, reports and publishing. Current tests also use some historical helpers | Preserve the test suite. No test module appeared in either current native JS map. Deleting tests offers no demonstrated shipped-byte reduction |
| Assets, routes, packages | Four icon references, five font assets, six Router entries and two native JS maps checked | No orphaned project asset or unused route confirmed. Three native dependency candidates require Q10 |
| Old generated output | `.expo/` and `dist-parity/` together held 13,503,499 bytes before this run | Ignored development artifacts. They are excluded from the production size measurements. No cleanup performed |

Lint reported no unused binding diagnostics. No abandoned large commented implementation, debug logger, TODO suppression or clearly unreachable screen was identified. Static analysis cannot prove the absence of all dynamically selected states. In particular, keys for theme colors, menu lookup, endpoint dispatch and route rewrites are intentional.

## 6. Loop optimization findings

The source inventory identified 287 selected loop, collection, string and lookup expressions, including **79 map, 37 filter, 13 find, 11 some, 3 every, 3 flatMap, 1 forEach, 1 sort, 5 for-of, 1 for and 1 while**. There is no live reduce chain. This is a syntactic count. It does not measure runtime calls. All identified sites are covered by the operation groups in section 4.

| Priority | Current work | Proposed change and proof |
| --- | --- | --- |
| P01 and P02 | Date formatting during projection and P × M avatar checks | Compare repeated and unique dates. Assert the same labels, three avatars in member order and authoritative analytics |
| A11 and P04 | Up to R × P lookups during project grouping, full search string construction for empty input | Group by ID using projected labels. Test same-name projects, missing projects and query order |
| P05 and P09 | Project links scan selected IDs repeatedly. Colliding keys restart project searches | Set membership for batch lookups. Validate identical key choices, ambiguous selections and missing links |
| P06 | Four whole-list filters at each target change | One ordered partition per task version. Keep gesture geometry O(1) |
| P10 and P11 | One full agenda sort and several filter-then-slice previews | Reuse agenda between day choices. Stop at a known preview cap only if profiling warrants it |
| Keep | Drawer groups, 42 grid positions, three status cards, static role arrays, two planning fields, screen resource map | Nested syntax over fixed or disjoint inputs is frequently linear overall. Rewriting all array methods would add maintenance |

The expensive repeated sorts in `tests/legacy/reporting.js:30-33` run in the historical harness. They are lower priority than any live interaction. The single growing sort in src is the upcoming agenda.

## 7. Rendering performance findings

**P03 is the largest mounting concern.** At the large fixture size, generating static Home or Team markup took about 40 ms at the median on the audit host. These figures describe React server rendering with native mocks. They do not predict Hermes commit duration, frame rate or UI layout time. Team and campaigns can grow to hundreds of cards. Pages renders full Markdown for every page. The local backend selects the same body as both body and preview in `../StoryOn/backend/src/modules/planning.rs:517-523`. This increases response bytes and client parsing even if a list is later windowed.

- Work and Board already own their vertical FlatLists. Board nests them in a horizontal scroll container. Keep that axis separation. For Team, retain the same member identity, active account dot, workload badge, role controls and removal confirmation. Preserve Home's three-member compact summary. Use the [React Native list guidance](https://reactnative.dev/docs/optimizing-flatlist-configuration) when measuring window sizes. Variable-height text and controls make guessed fixed offsets risky.
- Summary memoization at `src/workspace/Workspace.js:61`, filtered work at `src/screens/work/Work.js:42-47` and the deadline Set at `src/components/planning/CalendarPanel.js:54` are sensible. Derive lane and grouped data from stable arrays before considering row memoization. Passing a new closure to every memoized row can negate the benefit. A component subscribing directly to changed context will still see that update.
- P07 describes a propagation path. No re-render count was measured. Trace toast-only, refresh-only and data-changing commits separately. Keep useCallback on focused refresh and drawer close handlers where identity controls effect execution. No clear missing dependency in the current focus or subscription effects was found. Relative-day inputs need explicit invalidation under P01.
- Database IDs drive work, teams, notifications, projects and planning rows. Fixed bar, avatar and grid indexes are reasonable for stateless slots. Markdown indexes correspond to replaceable text spans. Comment/subtask index fallbacks are redundant when the adapter requires an ID. The keyed calendar remount in P10 deserves more attention than replacing every index.
- Gesture tracking updates two Animated values on JS movement. Highlight state changes when crossing lanes. Measure JS delay separately from native layout and drawing. Drawer and toast use native opacity or transform drivers. Preserve the accessible Move button and whole-row quest completion.

## 8. Memory leak findings

**No persistent leak was proven.** The strongest retention concern is P08. For visited items the retained data scales with the sum of discussion and subtask payload bytes, including strings. During successful full reloads the previous and new snapshots, intermediate parsed rows, ID lookup Maps and projection arrays can coexist. A03 can reduce that peak for routine writes.

| Owner | Cleanup or retention observed | Next measurement |
| --- | --- | --- |
| `src/components/layout/Screen.js:16-24` | Focus-scoped AppState subscription removed on cleanup | Count active listeners after 20 route transitions |
| `src/screens/work/Board.js:48,74-105` | Timer cleared on cancel, release and unmount. Delayed measurement checks its active object | Interrupt a drag with navigation, background and responder termination |
| `src/components/layout/Drawer.js:39-46` | Stops parallel animation and guards completion | Rapid open/close and Back must dispatch at most one navigation |
| `src/components/common/Toast.js:11-19`, `src/workspace/hooks.js:4-16` | Timer cleanup exists. Fade cancellation and duplicated active timers need P12 | Repeat messages, leave routes on stack and compare wakeups |
| `src/workspace/Workspace.js:71-90,127-168` | Some stale flags but pending requests can outlive the screen. Detail payloads persist | A05, A07, P08. Compare heap after open/back cycles and logout |
| `src/navigation/navigation.js:6-15` | Section push deliberately preserves Back history | Compare distinct visits, repeated navigation to same section, Home dismissal and true unmount. Avoid changing stack policy without evidence |

The font and icon inventory below gives encoded bytes. It cannot establish native texture memory. No unbounded image cache was found in application code.

## 9. Dependency and bundle analysis

`package-lock.json` uses lockfile version 3. There are 819 locked package paths apart from the root. The recursive manifest check resolved 779 physical installations under 649 distinct names. All installed path versions matched the lock. The other 40 paths are marked optional. The offline npm dependency tree command exited successfully and reported no dependency problems. No dependencies were installed, removed or upgraded.

| Dependency | Installed | SDK 58 range¹ | Disk bytes² | Role or evidence |
| --- | --- | --- | --- | --- |
| `@expo-google-fonts/fredoka` | 0.4.1 | — | 741,160 | Four named Fredoka weights |
| `@expo-google-fonts/medievalsharp` | 0.4.1 | — | 360,452 | One title face |
| `expo` | 58.1.4 | — | 6,564,803 | Runtime and SDK root |
| `expo-constants` | 58.0.16 | `~58.0.16` | 120,555 | Router peer and both maps |
| `expo-font` | 58.0.12 | `~58.0.12` | 3,069,061 | useFonts and app plugin |
| `expo-linking` | 58.0.17 | `~58.0.17` | 143,920 | OAuth handler and Router dependency |
| `expo-router` | 58.1.1 | `~58.1.1` | 4,263,383 | Entry, stack, params, rewrites |
| `expo-status-bar` | 58.0.6 | `~58.0.6` | 74,007 | Root status bar |
| `react` | 19.3.0 | `19.3.0` | 178,663 | JSX and hooks |
| `react-native` | 0.88.2 | `0.88.2` | 23,481,223 | Native runtime |
| `react-native-gesture-handler` | 3.3.0 | `~3.3.0` | 3,209,635 | Optional Router peer, Q10 |
| `react-native-reanimated` | 4.7.1 | `4.7.1` | 5,002,073 | Optional Router peer, Q10 |
| `react-native-safe-area-context` | 5.11.1 | `~5.11.1` | 292,067 | Native screen insets |
| `react-native-screens` | 4.31.0 | `~4.31.0` | 3,788,568 | Router dependency, both maps |
| `react-native-worklets` | 0.13.3 | `0.13.3` | 18,091,339 | Reanimated peer, Q10 |
| `eslint` | 9.39.5 | — | 3,088,648 | Dev lint only |
| `eslint-config-expo` | 58.0.4 | `~58.0.4` | 218,288 | Dev lint preset |

¹ SDK expectations came from the installed `node_modules/expo/bundledNativeModules.json`. All 13 entries with a range satisfied it. A dash indicates no matching range in that file. This is a local compatibility check with [Expo SDK 58](https://docs.expo.dev/versions/v58.0.0/), without an online Doctor or native linking test.

² Disk columns include files nested under each root package directory. Total node_modules was 420,824,017 bytes. Examples of disk-heavy tooling include hermes-compiler (49,055,642 bytes) and TypeScript (24,346,827 bytes). Do not use installed sizes as estimates of user downloads.

- **Duplicates.** 55 names had multiple physical versions, including semver (10 copies), debug (9) and minimatch (8). React, React Native, Router and the listed direct dependencies resolved once each. Different major version requirements can be legitimate. No forced override or bulk deduplication is justified from these counts.
- **Actual map evidence.** Each platform included 50 application JS files and a Router context. The maps contained expo-constants, expo-linking and react-native-screens. No module path for Gesture Handler, Reanimated, Worklets, React DOM, ESLint, TypeScript, Babel core or the test folder was found in these graphs. Do not remove Router dependencies simply because src does not import them. Native linkage needs an actual build comparison under Q10. No shipped heavy utility library with a demonstrated smaller replacement emerged.
- **Build tools.** Q09 records undeclared direct developer tooling. The installed React DOM 19.3.0 matches React through the override. TypeScript 6.0.3 and @types/react 19.3.4 resolve locally. A clean-install CI run was excluded by the no-install instruction.
- **Bundle residue.** Both exported JS bundles contained strings for selectedRoleText, updateDescription and migratePlanningDates. That supports Q05–Q07. It does not measure removable bytes. Use a matched before/after export.

### Current export sizes in bytes

| Platform | Production Hermes bytecode | Diagnostic minified JS without bytecode | Manifest asset references | Referenced asset bytes |
| --- | ---: | ---: | ---: | ---: |
| Android | 2,706,458 | 1,724,631 | 31 | 368,958 |
| iOS | 2,718,915 | 1,731,783 | 28 | 369,344 |

The two code columns are alternative exports. Do not add them. Asset totals sum the per-platform metadata references. Source maps, native executables, signing, store compression and device variants are excluded. The export used the public placeholder `https://audit.invalid`, offline mode and disabled dotenv loading. Older dist-parity bytecode predates the current edits and was excluded. No release APK, AAB or IPA was available.

### Asset references

| Asset | Dimensions | File bytes | Declared use |
| --- | --- | --- | --- |
| `assets/icons/android-icon-background.png` | 512 × 512 | 17549 | app.json:16 |
| `assets/icons/android-icon-foreground.png` | 512 × 512 | 78796 | app.json:15 |
| `assets/icons/android-icon-monochrome.png` | 432 × 432 | 4140 | app.json:17 |
| `assets/icons/icon.png` | 1024 × 1024 | 393493 | app.json:7 |

The four source icons total 493,978 bytes. The primary 1024-square PNG is the largest project asset. It is an app icon with no demonstrated scrolling impact. If binary size calls for it, compare a lossless repack and inspect icon masks on both systems. The five loaded fonts total 346,208 bytes. Only four Fredoka weights and one MedievalSharp face appeared in the export. The packaged Fredoka Light file was absent. The 22-pixel auth background tile in `src/screens/management/Settings.js:33-34` is intentional, tiny and repeated. Preserve the typography while measuring startup.

## 10. Production reliability issues

### Observed failure paths

| Scenario | Behavior in this snapshot | Evidence |
| --- | --- | --- |
| Several active guilds | Read and admin queries can choose different guilds | A01, local Rust source. No deployed-server test |
| In-flight navigation or draft changes | A delayed save can navigate or clear a later draft | A02 and A07, code path. Requires interleaving test |
| Failed refresh after a confirmed write | Committed marker observed. Provider clears data on a non-401 follow-up failure | A03, offline service probe and provider source |
| Missing create response | A null response after one createPage call produced Invalid StoryOn record without a committed marker | A04, offline probe. Server persistence unknown |
| Malformed analytics | Service accepted five valid summary numbers and a projects array containing null. Projection threw while reading id | A06, reproduced offline |
| Same project name | Two different project IDs became one group headed Same · 2 | A11, reproduced offline |
| Title-only page edit | A preview consisting of four spaces, sample text and a newline became just sample text | Q02, reproduced through prepareEditorValues |
| Native cookies, OS transport and session expiry | Registration sets omit, login requires restored account ID, logout clears workspace. OS storage behavior remains unverified | A08 and A12. See [React Native networking](https://reactnative.dev/docs/network) and [Expo public environment variables](https://docs.expo.dev/guides/environment-variables.md) |

**Positive safeguards.** Empty-state paths exist for campaigns, open quests, planning, search, Board, notifications, discussions and unavailable records. Startup has loading, setup, retry and service health checks. Sessions clear on handled expiry paths. A failed ordinary manual refresh retains data. The save path catches service errors and checks permissions. Repeated authentication and quest submissions have guards. No definite unhandled promise rejection was reproduced. A swallowed link rejection and stale responses are different failures, covered by Q03 and A07.

**Privacy and accessibility.** Static scans found no obvious embedded API secret, private key, console logging or debugger statement in src. This is limited to inspected content, excludes historical secrets and does not substitute for a security assessment. No public environment value should contain a server secret. Account status is labeled Active, which reflects membership. It does not establish real-time presence. Buttons, tabs, role radios, quest checkboxes and accessible Move alternatives are useful safeguards. Q01 applies the [W3C normal-text contrast guidance](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html) as a design target. No device accessibility certification is implied.

## 11. File-by-file findings

### Source and test index

The numeric column counts lines through the last nonblank line. A dash in the issue column means no separate action was identified in that file. Follow the IDs to the complete findings below. Section 4 gives the per-operation line ranges.

| File | Lines | Review focus | Issues |
| --- | --- | --- | --- |
| `src/app/index.js` | 48 | Dashboard, bounded quests and latest rows. Maintain section offset | A09, P11, Q04 |
| `src/app/workspaceSection.js` | 25 | Section dispatcher, Back history and scroll ownership | P03, Q11 |
| `src/app/_layout.js` | 22 | Five fonts then provider then stack. Measure first usable view | — |
| `src/navigation/menu.js` | 8 | 14 menu destinations. Search is a separate entry | — |
| `src/navigation/navigation.js` | 15 | Five explicit helpers for push, dismissal and fallback | P08, Q11 |
| `src/styles/dashboard.js` | 132 | Component style groups and selected role key | Q01, Q07 |
| `src/styles/shell.js` | 113 | Drawer, header, modal styles and box geometry | Q07 |
| `src/styles/theme.js` | 28 | Central palette and five typefaces. Dynamic keys are legitimate | Q01 |
| `src/styles/ui.js` | 34 | Common layouts, control states and multiline fields | — |
| `src/utils/editor.js` | 107 | Field allowlists, option derivation, date and label validation | A02, A11, P05, P09, Q02, Q06 |
| `src/utils/markdown.js` | 32 | String formatting, Markdown split and inline URL recognition | Q03 |
| `src/utils/planningDates.js` | 94 | Live date validation plus retired timeline and migration | P10, Q05 |
| `src/utils/workFeatures.js` | 57 | Live grouping, search and drop geometry alongside custom fields | A11, P04, P06, Q05 |
| `src/workspace/hooks.js` | 17 | Day interval and transient feedback state | P01, P07, P12 |
| `src/workspace/model.js` | 63 | Projection, avatar aggregation, due display and old rules | A06, A10, A11, P01, P02, Q05 |
| `src/workspace/session.js` | 47 | Restore, commit and error translation | A04, A06, A07 |
| `src/workspace/Workspace.js` | 216 | Session, state coordination, reads, writes, context and feedback | A01, A03, A04, A05, A07, A08, A10, A12, P01, P07, P08 |
| `src/app/edit/createOrEditRecord.js` | 67 | Named route, field builder and submit lifecycle | A02, P05, P09, Q11 |
| `src/app/item/workItemDetails.js` | 86 | Overview, discussion, subtasks and Relations preview | A02, A07, A09, P03, P08, P11, Q11 |
| `src/app/page/wikiPageDetails.js` | 25 | Named route, page rendering and confirmed deletion | Q11 |
| `src/components/common/Controls.js` | 56 | Shared controls, choice mounting and field labels | A06, P04, P05 |
| `src/components/common/DeleteButton.js` | 24 | Owner/admin guard and cascade confirmation | A01, P07 |
| `src/components/common/IconButton.js` | 20 | Labeled icon primitive. Keep | — |
| `src/components/common/NeoBox.js` | 56 | Shared native shadow and press feedback. Keep | — |
| `src/components/common/Panel.js` | 25 | Titled card primitive. Keep | — |
| `src/components/common/Toast.js` | 28 | Native fades and tick retrigger | P12 |
| `src/components/dashboard/HomePanels.js` | 67 | Welcome, horizontal campaigns and guarded quest completion | P01, P03 |
| `src/components/dashboard/MembersPanel.js` | 70 | Active membership status, compact Home and full Team | P03, Q07 |
| `src/components/dashboard/StatsRow.js` | 30 | Three fixed metrics. Verify authoritative totals | — |
| `src/components/editor/Markdown.js` | 16 | Nested text spans and external links | P03, Q03 |
| `src/components/editor/MarkdownEditor.js` | 23 | Formatting, selection and optional preview | Q02 |
| `src/components/layout/Drawer.js` | 102 | Native slide and overlay, deferred navigation and sign-out | P12 |
| `src/components/layout/Header.js` | 77 | Responsive actions, labels and capped avatars | — |
| `src/components/layout/Screen.js` | 47 | Authentication gate, focus refresh and safe areas | A05, A10, P03, P07 |
| `src/components/planning/CalendarPanel.js` | 111 | Fixed date grid, selection key and deadlines | P10, P12, Q01 |
| `src/components/planning/CycleSummary.js` | 23 | Authoritative totals and conditional linked preview | P11 |
| `src/components/planning/PlanningRecord.js` | 25 | Display dates and optional countdowns | — |
| `src/components/work/ProjectCard.js` | 43 | Progress and three-avatar preview | P02 |
| `src/components/work/TaskRow.js` | 52 | Quest checkbox and separate work-item link | P01, Q01, Q06 |
| `src/screens/management/Operations.js` | 21 | Read filters and global save call | A03, P03 |
| `src/screens/management/Settings.js` | 188 | Sign-in, registration, profile and disabled native OAuth | A08 |
| `src/screens/management/Team.js` | 63 | Member guard, role actions and modal | A01, Q07 |
| `src/screens/planning/Planning.js` | 87 | Agenda, planning lists, page bodies and analytics | A06, P03, P10, P12 |
| `src/screens/work/Board.js` | 148 | Gesture lifecycle, auto-scroll and column lists | P06, Q10 |
| `src/screens/work/Work.js` | 79 | Filtering, grouping, command palette and project views | A09, A11, P03, P04, Q06 |
| `src/services/api/account.js` | 21 | Active ID and role check, account endpoints | A01 |
| `src/services/api/client.js` | 47 | Origin, cookies, response and URL handling | A04, A05, A06, A08, A12 |
| `src/services/api/endpoints.js` | 45 | 42 method/path pairs including dynamic operations | — |
| `src/services/api/remoteWorkspace.js` | 90 | Staleness, bulk reads and mutation reconciliation | A01, A02, A03, A04, A05, A07, A09, A10, P08, Q06, Q08 |
| `src/services/api/resourceContracts.js` | 90 | Payload and response adaptation, per-item collaboration | A02, A04, A05, A06, A09, P09, Q02, Q06 |
| `tests/api/apiWorkspace.test.js` | 237 | Registration, sessions, permissions, edits and mocked writes | A08 |
| `tests/api/backend.test.js` | 107 | Local router and catalogue comparison, transport and payloads | Q06 |
| `tests/api/remoteWorkspace.test.js` | 93 | Stale gating, changes and committed-read failures | A10 |
| `tests/components/editor.test.js` | 95 | Editor defaults, form constraints and Markdown behavior | — |
| `tests/components/render.test.cjs` | 391 | Static render and routing harness. No native lifecycle | Q09 |
| `tests/fixtures/storyon-routes.json` | 44 | 42-method route snapshot, fallback without sibling checkout | — |
| `tests/fixtures/workspace.js` | 35 | Synthetic examples and retired collections | — |
| `tests/legacy/parity.test.js` | 85 | Historical behavior and transfers | Q05 |
| `tests/legacy/publishing.js` | 3 | Historical public URL fixture | — |
| `tests/legacy/reporting.js` | 81 | Historical reports and time summaries | — |
| `tests/legacy/transfers.js` | 45 | Historical export and import transformations | — |
| `tests/legacy/workspaceSchema.js` | 24 | Legacy container and revision checks | — |
| `tests/legacy/workspaceStorage.js` | 65 | Historical storage migration, backups and fixture writes | Q05 |
| `tests/legacy/workspaceValidation.test.js` | 57 | Legacy failure checks | — |
| `tests/utils/planningDates.test.js` | 71 | UTC date math, migration and historical timeline | Q05 |
| `tests/utils/workFeatures.test.js` | 27 | Grouping and drag boundaries | — |

### Configuration and remaining files

| File or directory | Coverage | Review focus | Issues |
| --- | --- | --- | --- |
| `package.json` | 38 | Manifest, entry, scripts, overrides and dependencies | Q09, Q10 |
| `app.json` | 40 | Native targets, icons and four legacy path rewrites. Real deep links still need proof | Q11 |
| `jsconfig.json` | 5 | JavaScript checks cover src, strict disabled. No test type coverage claimed | Q09 |
| `eslint.config.js` | 10 | Expo flat preset. Only dist explicitly ignored in this file | — |
| `.gitignore` | 70 | Ignores secrets, test exports, generated directories and personal notes | — |
| `README.md` | 50 | Directory guide, setup and verification | Q08 |
| `.env.example` | 3 | Example origin only | A12 |
| `package-lock.json` | root and packages | Lock schema 3, see section 9 | Q09, Q10 |
| `docs/BACKEND_CONTRACT.md` | 1–36 | Session, resource limitations and administration warning | A01, A08, A09, A11, Q08 |
| `docs/api_endpoints.md` | 1–87 | Ignored local reference. Route parity checked against router and fixture | — |
| `AGENTS.md` and `.agents/skills/*/SKILL.md` | root + 7 skills | Read before review. Earlier entry examples do not match live routing | Q08 |
| `assets/icons/*.png` | 4 files | Every asset individually measured in section 9 | — |
| `postman/StoryOn.postman_collection.json` and `postman/StoryOn.postman_environment.json` | 2 files | Ignored, parsed structurally, 42 collection requests. No replay or disclosure of values | — |
| `.env.local` | keys only | Ignored. Only EXPO_PUBLIC_API_ORIGIN observed. Export substituted a placeholder | A12 |
| `.claude/settings.json`, `LICENSE`, `PROJECT_REPORT.local.md` | local metadata | Tool configuration, licensing and ignored private guide. Outside the route graph | — |
| `.expo/`, `dist-parity/`, `node_modules/` | generated | Inventory, package versions and compiled assets summarized in sections 5 and 9 | Q10 |

### Findings register

Locations are relative to the mobile project root. Each first location contains the existing excerpt. Other locations show dependencies or supporting evidence. **Recommended code is illustrative**. Helper names such as mergeIntoCurrentItem, nextFive and requireAdmin describe intended logic. They are not existing APIs or applied changes. The server example is language-neutral pseudocode. Risks below describe implementing the change, separate from issue severity.


### API, reliability and user data

<a id="finding-a01"></a>

#### A01 · Critical · Admin writes can target another workspace

`src/workspace/Workspace.js:98-105`, `src/services/api/account.js:1-4`, `src/services/api/remoteWorkspace.js:36-41,66`, `src/screens/management/Team.js:12-31`, `src/components/common/DeleteButton.js:15-20`, `docs/BACKEND_CONTRACT.md:34`, `../StoryOn/backend/src/modules/workspace.rs:119-135,207-228`, `../StoryOn/backend/src/modules/projects/mod.rs:303-310,564-573,748-753`

Local server review confirms that reads choose the newest active membership. Team writes choose the oldest admin or owner membership. Project administration orders by role and join date. A person who administers two guilds can invite someone into a guild other than the one on screen. A work key and number reused across guilds also make deletion dangerous. No live write was attempted. Deployment parity is unknown.

| Review | Evidence and proposed change |
| --- | --- |
| Existing code | `canManageWorkspace(user, dataRef.current.members)` |
| Recommended code | `const target = await currentWorkspace(user); await requireAdmin(user, target.id); await mutateWithin(target.id, change)` |
| Expected improvement | Resolve the same target for every read and write on the server. Reject a changed workspace via a server-checked context or version if membership can change mid-session. Block multi-workspace admin rollout until proven. |
| Change risk | High. Server authorization and account switching require coordinated tests. Client role checks alone cannot establish the target. |

<a id="finding-a02"></a>

#### A02 · High · Drafts can overwrite newer work or disappear

`src/app/item/workItemDetails.js:31-45,50-58,81-82`, `src/app/edit/createOrEditRecord.js:24-39,48-55,64-65`, `src/utils/editor.js:64-66`, `src/services/api/resourceContracts.js:72`, `src/services/api/remoteWorkspace.js:61-65`

Open a work item, edit its description in the full editor and go back. A retained detail component can show and save its old initial value. A delayed comment success also calls setDraft('') even if the user has typed another message. The editor stays editable during submission and can navigate back after the user already left. Sending untouched fields compounds stale updates.

| Review | Evidence and proposed change |
| --- | --- |
| Existing code | `const [description, setDescription] = useState(item?.description \|\| '');` |
| Recommended code | `const displayed = draftDescription ?? item.description; if (revision.current === submittedRevision) setDraft(''); if (stillOnEditor && saved) back()` |
| Expected improvement | Use dirty overrides, snapshot the submitted value and tab, reset only the matching revision and guard delayed navigation. Disable conflicting edits during save. Send only dirty fields where the contract permits. Prompt on an observed conflicting base value. |
| Change risk | Medium. Preserve intentional empty strings, Markdown whitespace and unsaved local edits. Cross-device conflict prevention needs server support. |

<a id="finding-a03"></a>

#### A03 · High · A successful write triggers a full reload and can unmount open screens

`src/services/api/remoteWorkspace.js:35-87`, `src/workspace/Workspace.js:105-121,178-180`, `src/screens/management/Operations.js:14-17`

After the one write every collection plus analytics is fetched. A notification read uses 11 calls, and a comment uses 13. A subsequent list failure sets mutationCommitted, sets data to null for non-401 failures, and replaces the entire navigation tree with recovery UI. A saved change can cost other open forms their state.

| Review | Evidence and proposed change |
| --- | --- |
| Existing code | `const next = await loadWorkspace();` |
| Recommended code | `if (resource === 'notifications') return { ...current, notifications: await resources.list('notifications') }` |
| Expected improvement | First isolate notification reads. Keep write acknowledgement separate from the follow-up read in the existing try/catch. On read failure retain last good non-sensitive data for the same session, flag stale, disable conflicting actions and retry reads only. Keep full invalidation for cascades. Target two calls for one notification. |
| Change risk | Medium. Preserve 401 clearing, authoritative counts, member permissions and details. Never continue to expose revoked access. |

<a id="finding-a04"></a>

#### A04 · High · An ambiguous create can lead to duplicate submissions

`src/services/api/resourceContracts.js:63-67`, `src/services/api/client.js:6-21`, `src/services/api/remoteWorkspace.js:40,69-86`, `src/workspace/Workspace.js:109-121`, `src/workspace/session.js:35-45`

A successful POST followed by invalid JSON, a missing id or a lost reply throws before the committed-read guard. The generic error encourages trying again even though the server may have inserted a row. The client has no automatic replay, which is good.

| Review | Evidence and proposed change |
| --- | --- |
| Existing code | `return fromApi(resource, await api.call('create' + operation, { body: createPayload(resource, values, data) }));` |
| Recommended code | `if (writeSent && !outcomeKnown) return { state: 'unknown', retryReadOnly: true }` |
| Expected improvement | Distinguish validation rejection, confirmed success with stale reads, and unknown outcome. Retain inputs, tell the user to reconcile against server data and offer read-only recovery. Use an idempotency key only if the server implements it. |
| Change risk | Medium. Do not infer success from a matching title or silently retry a non-idempotent request. |

<a id="finding-a05"></a>

#### A05 · High · One slow request blocks unrelated work

`src/workspace/Workspace.js:94-105,141-167,183-202`, `src/services/api/client.js:4-12,41-44`, `src/services/api/resourceContracts.js:56-60,80-84`, `src/services/api/remoteWorkspace.js:19-31`, `src/components/layout/Screen.js:16-24`

A background refresh shares a ref with saves, login and logout. It suppresses manual refresh and denies edits while waiting, even when no spinner is shown. The transport takes a signal but these owners have no deadline. One rejected Promise.all does not stop siblings.

| Review | Evidence and proposed change |
| --- | --- |
| Existing code | `if (busy.current \|\| !user \|\| !dataRef.current) return;` |
| Recommended code | `const timer = setTimeout(() => controller.abort(), readBudgetMs); try { return await load(controller.signal) } finally { clearTimeout(timer) }` |
| Expected improvement | Forward signals through all read helpers. Cancel superseded requests, gate commits by session and sequence, and keep a separate write guard. Derive the deadline from measured mobile latency. Allow logout to invalidate pending reads. |
| Change risk | Medium. Cancellation of a sent write does not establish rollback. Apply A04 and test slow cellular connections. |

<a id="finding-a06"></a>

#### A06 · High · Unchecked response fields can reach render code

`src/workspace/model.js:34-36`, `src/services/api/resourceContracts.js:38-50,74-84`, `src/workspace/session.js:18-21`, `src/services/api/client.js:13-21`, `src/screens/planning/Planning.js:72-84`, `src/components/common/Controls.js:42-46`

The analytics service checks the array and top-level numbers only. A null element throws on row.id in summarize. A work item with an object title and valid priority and labels passes fromApi. Bad text, progress or Markdown can reach native props or text processing. A 204 is accepted generically even for operations expecting data.

| Review | Evidence and proposed change |
| --- | --- |
| Existing code | `const metrics = new Map(analytics?.projects.map(row => [row.id, row]));` |
| Recommended code | `if (!metrics.projects.every(p => p && typeof p.id === 'string' && Number.isFinite(p.progress))) throw Error('Invalid project metrics')` |
| Expected improvement | Validate fields actually consumed, including string IDs, titles, labels, dates and finite progress. Enforce endpoint-specific empty response rules. Reject at the service boundary so refresh retains the previous snapshot and recovery stays reachable. |
| Change risk | Low to medium. Keep documented optional fields and nullable dates. Avoid a large schema dependency. |

<a id="finding-a07"></a>

#### A07 · High · Detail loads race with workspace replacement

`src/workspace/Workspace.js:127-139,146-159`, `src/workspace/session.js:29-32`, `src/app/item/workItemDetails.js:22-28`, `src/services/api/remoteWorkspace.js:73-83`

Start loading discussion A, then finish another detail or an unrelated refresh. The whole reference changes and the valid response for A is dropped. In the opposite order a save can replace a newly loaded discussion using its earlier snapshot. The effect flag guards local state only. A late completion can leave a ready screen showing empty detail arrays.

| Review | Evidence and proposed change |
| --- | --- |
| Existing code | `if (dataRef.current !== snapshot) throw Error('Workspace changed. Reload this item.');` |
| Recommended code | `if (session !== currentSession \|\| sequence !== latestByItem.get(id)) return; mergeIntoCurrentItem(id, details)` |
| Expected improvement | Use per-item sequence plus session and deletion checks. Merge into the latest records, including when a save resolves. Coalesce simultaneous loads for one ID and retire the entry on settle. Test both response orders. |
| Change risk | Medium. Drop stale private data on account change and give newer edits precedence. |

<a id="finding-a08"></a>

#### A08 · High · Native session isolation needs a release test

`src/services/api/client.js:8-10`, `src/workspace/Workspace.js:71-83,182-203`, `src/screens/management/Settings.js:78-91`, `tests/api/apiWorkspace.test.js:21-44`, `../StoryOn/backend/src/modules/auth/mod.rs:252,350`

Both local server flows create a cookie. The mocked test equates the include option with an accepted session. This proves intent only. Registration correctly returns to Sign in in JS. A native cookie surviving relaunch would defeat the explicit-login requirement. Device behavior was not tested.

| Review | Evidence and proposed change |
| --- | --- |
| Existing code | `credentials: path.split('?')[0] === endpoints.postAuthRegister.path ? 'omit' : 'include',` |
| Recommended code | `await registerDisposableUser(); await coldRestart(); expectVisible('Sign in'); expectWorkspaceReads(0)` |
| Expected improvement | Add this native acceptance test after approval, including expiry, logout and a second user. Count protected collection reads separately from the /auth/me probe. If either OS persists a registration session, agree a registration-only server contract before shipping. |
| Change risk | Low for testing, high for changing authentication semantics. Preserve browser login compatibility and avoid storing tokens locally. |

<a id="finding-a09"></a>

#### A09 · High · Capped responses look complete and can hide a new comment

`src/app/item/workItemDetails.js:40-45,66-74`, `src/screens/work/Work.js:71-76`, `src/services/api/remoteWorkspace.js:43-56,75-79`, `src/services/api/resourceContracts.js:80-88`, `src/app/index.js:35-41`, `../StoryOn/backend/src/modules/projects/mod.rs:309-310,603-604,668-669`

Work items are the newest 1,000 by creation. Comments and subtasks are the oldest 500 per item. Once full, reloading can exclude a newly posted comment. The app discards the successful create result and clears the input. Search and empty states also describe only loaded items. This is a boundary case in the local contract.

| Review | Evidence and proposed change |
| --- | --- |
| Existing code | `if (await update(change)) setDraft('');` |
| Recommended code | `const atLimit = comments.length >= 500; if (atLimit && !comments.some(c => c.id === created.id)) showSavedOutsideWindow()` |
| Expected improvement | Keep the confirmed ID for reconciliation. Warn that results may be partial at the observed cap and distinguish saved-but-outside-window from failure. Ask for cursor or total support before adding pagination. Continue using server analytics. |
| Change risk | Medium. Exactly 500 may be complete. Avoid inventing query parameters, double counting or changing list order. |

<a id="finding-a10"></a>

#### A10 · Medium · Refresh can mix different snapshots

`src/services/api/remoteWorkspace.js:6-26`, `src/workspace/Workspace.js:141-163`, `src/workspace/model.js:34-45`, `src/components/layout/Screen.js:16-24`, `tests/api/remoteWorkspace.test.js:1-35`

Board and Calendar refresh items only. Returning immediately to Home can combine new task states with old analytics, cycle or member totals. Timestamps are advanced even when the batch fails, intentionally throttling errors. One failed request discards successful siblings. A failed attempt can appear fresh for five minutes.

| Review | Evidence and proposed change |
| --- | --- |
| Existing code | `keys.forEach(key => updated.set(key, Date.now()));` |
| Recommended code | `lastAttempt.set(key, now); const patch = await load(keys); for (const key of keys) lastSuccess.set(key, now)` |
| Expected improvement | Separate throttling from successful freshness. Invalidate dependent totals on relevant changes and refresh only when needed. Keep the current manual bypass and group records that must be coherent. |
| Change risk | Medium. Avoid new polling, retry storms and counts inferred from a capped item list. |

<a id="finding-a11"></a>

#### A11 · Medium · Display names collapse distinct records

`src/utils/workFeatures.js:24-32`, `src/screens/work/Work.js:42-46`, `src/workspace/model.js:28,42`, `src/utils/editor.js:18-24`, `../StoryOn/backend/src/modules/projects/mod.rs:46-58,358-386`

Two project IDs called Same produced one heading in the offline probe. Mine and avatar selection compare member names. Cycle and module options compare project names, which can include links from a same-name project that the server then rejects.

| Review | Evidence and proposed change |
| --- | --- |
| Existing code | `const label = group === 'Project' ? projects.find(project => project.id === task.project)?.name \|\| 'Unknown project' : task[group.toLowerCase()] \|\| 'Unassigned';` |
| Recommended code | `const bucketKey = group === 'Project' ? task.project : label; const heading = task.projectName ?? 'Unknown project'` |
| Expected improvement | Group by the existing project ID, retaining distinct labels or keys. Use IDs for people and planning links only once available in reads. Until then flag ambiguous matches and preserve explicit selections. |
| Change risk | Medium. Broader identity fixes require the backend. Keep insertion order and the unassigned case. |

<a id="finding-a12"></a>

#### A12 · Medium · Release origin validation permits HTTP and placeholder deployments

`src/services/api/client.js:37-40`, `src/workspace/Workspace.js:13-22`, `.env.example:1-3`

Release configuration accepts arbitrary HTTP and valid-looking placeholders. The OS may reject the connection or an insecure configuration may permit plain transport. An origin alone is public bundle data. No hardcoded production secret was found in the inspected app.

| Review | Evidence and proposed change |
| --- | --- |
| Existing code | `if (!['https:', 'http:'].includes(url.protocol) \|\| url.username \|\| url.password \|\| url.search \|\| url.hash \|\| url.pathname !== '/') throw Error('Configure an API origin without a path or credentials');` |
| Recommended code | `if (release && (url.protocol !== 'https:' \|\| !approvedHosts.has(url.hostname))) throw Error('Invalid release origin')` |
| Expected improvement | Validate the public origin in the release workflow and fail before packaging. Preserve explicit development origins. Keep server keys out of EXPO_PUBLIC settings. |
| Change risk | Low. Supply a maintained release host list or at least reject non-HTTPS and known example hosts. Test staging separately. |

### Performance and memory

<a id="finding-p01"></a>

#### P01 · Medium · Summary formats the same deadline repeatedly and can age past midnight

`src/workspace/model.js:8-14,21-32`, `src/workspace/Workspace.js:60-62`, `src/components/dashboard/HomePanels.js:10-12,43`, `src/components/work/TaskRow.js:7-10,44`, `src/workspace/hooks.js:4-10`

Every dated item creates local dates and can invoke locale formatting. The repeated-deadline benchmark in section 13 isolates a large host cost. The memoized summary has no day dependency. Quest labels can advance independently of Work rows, search metadata and the welcome weekday.

| Review | Evidence and proposed change |
| --- | --- |
| Existing code | `meta: [project?.name, dueLabel(item.due)].filter(Boolean).join(' · ')` |
| Recommended code | `/* inside the loop, sharing one Map per summary */ if (!labels.has(due)) labels.set(due, dueLabel(due)); const label = labels.get(due)` |
| Expected improvement | Reuse labels within one projection, supply a stable local day and invalidate on rollover or foreground. Reuse a formatter within the projection for distinct dates if profiling warrants it. Keep searchable metadata and local date semantics. |
| Change risk | Low to medium. Test midnight, time zones and locale changes. The cache uses one entry per distinct deadline. |

<a id="finding-p02"></a>

#### P02 · Medium · Campaign avatars scan all members for every project

`src/workspace/model.js:18-44`, `src/components/work/ProjectCard.js:33-38`

500 projects and 500 members require 250,000 membership probes even for projects with no owners. Each filter materializes all matches. The returned object also carries the owner Set, which the card never reads.

| Review | Evidence and proposed change |
| --- | --- |
| Existing code | `avatars: members.filter(m => p.owners.has(m.name)).slice(0, 3).map(m => m.avatar),` |
| Recommended code | `for (const m of members) for (const project of byOwner.get(m.name) ?? []) if (project.avatars.length < 3) project.avatars.push(m.avatar)` |
| Expected improvement | Index unique project memberships by owner while processing items. Then scan members once in existing order. Return display fields without sets. For a smaller change, skip empty sets and stop each scan after three matches. |
| Change risk | Medium. Duplicate names still require A11. Preserve member order and duplicate-name behaviour until the identity contract changes. |

<a id="finding-p03"></a>

#### P03 · Medium · Large lists eagerly build all cards and page bodies

`src/components/dashboard/MembersPanel.js:56-66`, `src/components/layout/Screen.js:38-42`, `src/app/workspaceSection.js:22-23`, `src/components/dashboard/HomePanels.js:21-35`, `src/screens/planning/Planning.js:25-27,56-66,82-85`, `src/screens/work/Work.js:14-26`, `src/screens/management/Operations.js:11-18`, `src/app/item/workItemDetails.js:66-74`, `src/components/editor/Markdown.js:6-14`

Team can mount 500 member cards with role controls. Home caps member and quest previews but maps every campaign. Pages expands every body into Markdown elements. Projects, planning, notifications and discussion also use eager vertical views. See measured host rendering in section 13.

| Review | Evidence and proposed change |
| --- | --- |
| Existing code | `(onManage ? members.slice(0, 3) : members).map(m => (` |
| Recommended code | `<FlatList data={members} keyExtractor={m => m.id} renderItem={renderMember} ListHeaderComponent={teamHeader} />` |
| Expected improvement | First make Team own the vertical list with Screen scroll disabled and forward refresh, keyboard and header behavior. Use a horizontal window for campaigns and virtualize full page rows when measured. Keep complete content accessible and the existing MemberCard styling. |
| Change risk | Medium. Verify scroll restoration, focus, variable heights, snapping, section offsets, screen readers and large type. |

<a id="finding-p04"></a>

#### P04 · Medium · Work list rebuilds search text, commands and grouped rows

`src/screens/work/Work.js:41-49,56-69`, `src/utils/workFeatures.js:24-44`, `src/components/common/Controls.js:22-31`

Even an empty term constructs every qualifying search string. Grouped rows are recreated outside the filter memo. Project lookup rescans the project list. Command search builds all commands and renders every match inside a single FlatList header. This work scales with text and matches per keystroke.

| Review | Evidence and proposed change |
| --- | --- |
| Existing code | `[t.id, t.title, t.description, t.assignee, t.meta, ...t.labels].join(' ').toLowerCase().includes(term)` |
| Recommended code | `const matchesText = !term \|\| searchableText(t).includes(term); const rows = useMemo(() => groupedWork(results, mode, projects), [results, mode, projects])` |
| Expected improvement | Use the existing task projection for project headings and ID keys. Generate static commands once and dynamic labels on relevant data changes. Window large command result sets without changing Enter order. Cache normalized text only if measured CPU savings justify memory. |
| Change risk | Low to medium. Include label, deadline, metadata and case changes in invalidation. Preserve search ordering and Escape. |

<a id="finding-p05"></a>

#### P05 · Medium · The editor derives unused options on every keystroke

`src/app/edit/createOrEditRecord.js:24-28,47-61`, `src/utils/editor.js:17-30,33-46`, `src/components/common/Controls.js:22-31`

Typing a wiki title still constructs member, project, cycle and module choices. Large choices mount every chip. Initiative toggles run a linear includes for every project.

| Review | Evidence and proposed change |
| --- | --- |
| Existing code | `const options = editorOptions(kind, data, projects, form.project);` |
| Recommended code | `const selectedIds = new Set(form.projectIds); const selected = selectedIds.has(project.id)` |
| Expected improvement | Derive only fields in the active definition. Stabilize filtered projects before memoizing options against relevant arrays and selected project. For large option sets measure a searchable window that keeps selected values visible. |
| Change risk | Low to medium. Keep reset of invalid cycle and module selections and the existing smaller option groups. |

<a id="finding-p06"></a>

#### P06 · Medium · Board re-filters all items on each lane change

`src/screens/work/Board.js:36-48,57-68,107-129`, `src/utils/workFeatures.js:47-56`

All four column arrays and row closures are rebuilt when drag target or saving changes. Movement uses animated values and target state changes only at lane boundaries. The four passes remain linear in task count.

| Review | Evidence and proposed change |
| --- | --- |
| Existing code | `const items = summary.tasks.filter(item => item.status === status);` |
| Recommended code | `const lanes = useMemo(() => partitionByStatus(summary.tasks, statuses), [summary.tasks])` |
| Expected improvement | Partition once into four ordered arrays when tasks change. Keep refs for coordinates and existing Move alternative. Recheck row props before adding any row memoization. |
| Change risk | Low. Retain ordering, empty lanes, unknown-status handling and cancel-on-gutter behavior. Profile on device. |

<a id="finding-p07"></a>

#### P07 · Medium · Provider updates reach unrelated consumers

`src/workspace/Workspace.js:47-62,204-215`, `src/workspace/hooks.js:13-16`, `src/components/common/DeleteButton.js:6-8`, `src/components/layout/Screen.js:14-24`

Every toast tick creates a new context object and new action closures even with unchanged records. Mounted readers including delete controls can update. Provider commits also recheck membership. Existing summary and refresh memoization already limit some work.

| Review | Evidence and proposed change |
| --- | --- |
| Existing code | `<Workspace.Provider key={user?.id \|\| 'signed-out'} value={{ data, summary, save, remove, user, canManage, authenticate, signOut, refresh,` |
| Recommended code | `const notify = useCallback(message => toastRef.current?.show(message), [])` |
| Expected improvement | If profiling confirms propagation, move transient message and tick state into a small toast host with a stable notifier. Keep the session key, clear messages on logout and guard null hosts. Consider stabilizing provider actions and value only after measuring. |
| Change risk | Medium. A stale action closure is worse than an extra render. Preserve repeated identical messages and permission updates. |

<a id="finding-p08"></a>

#### P08 · Medium · Discussion history accumulates across item visits

`src/workspace/Workspace.js:127-138,149-157`, `src/services/api/remoteWorkspace.js:72-83`, `src/app/item/workItemDetails.js:22-31`, `src/navigation/navigation.js:9-14`

Every visited item can retain full comments and subtasks until logout, removal or a full state reset. Refresh and unrelated writes preserve those arrays. Reopening still requests details. Pushed routes may also retain component state. This is bounded retention, with no measured native heap leak.

| Review | Evidence and proposed change |
| --- | --- |
| Existing code | `return old?.detailsLoaded` |
| Recommended code | `if (!openItemIds.has(row.id)) return row; return preserveDetails(row, previous)` |
| Expected improvement | Track active and back-stack detail owners or release detail payloads on final unmount. Use a shared merge helper for refresh and commit. Verify warm back navigation before selecting any retention cap. |
| Change risk | Medium. Never discard visible data or drafts. Do not evict on blur alone when an editor can return to the same item. |

<a id="finding-p09"></a>

#### P09 · Low · Initiative validation and key generation repeatedly scan projects

`src/utils/editor.js:94-103`, `src/services/api/resourceContracts.js:2-7,23-24`, `src/app/edit/createOrEditRecord.js:59-61`

Each candidate key restarts a search. Selecting K projects also scans P projects on each validation and payload lookup. There are at most 500 projects in the current local list. This runs on submit, so it ranks below interaction costs.

| Review | Evidence and proposed change |
| --- | --- |
| Existing code | `while (data.projects.some(p => p.key === key)) key = base + suffix++;` |
| Recommended code | `const keys = new Set(data.projects.map(p => p.key)); while (keys.has(key)) key = base + suffix++` |
| Expected improvement | Build a key Set for collision handling and an ID Set for multi-project validation. Reuse ID membership when mapping many links. Keep the unambiguous legacy-name fallback only if needed. |
| Change risk | Low. Additional O(P) storage. The server must still arbitrate concurrent duplicate keys. |

<a id="finding-p10"></a>

#### P10 · Low · Upcoming work is sorted again on day selection

`src/screens/planning/Planning.js:35-41`, `src/components/planning/CalendarPanel.js:41-54,83-87`, `src/utils/planningDates.js:76`

Changing the selected day recomputes a sort that depends only on tasks and today. Passing selected as initialDay also remounts CalendarContent, rebuilding its deadline Set. Events default to an empty array in current callers.

| Review | Evidence and proposed change |
| --- | --- |
| Existing code | `const upcoming = summary.tasks.filter(t => t.due >= today && !t.done)` |
| Recommended code | `const upcoming = useMemo(() => nextFive(summary.tasks, today), [summary.tasks, today])` |
| Expected improvement | Keep the simple sort unless measurements justify a stable five-entry insertion buffer. Let the route own the selected day and preserve the displayed month and scroll state. Keep the fixed 42-cell layout. |
| Change risk | Low to medium. Preserve ties, Today, month navigation and incoming deep links. |

<a id="finding-p11"></a>

#### P11 · Low · Small previews allocate full filtered arrays

`src/app/index.js:33-40`, `src/app/item/workItemDetails.js:77-79`, `src/components/planning/CycleSummary.js:8-18`

Home needs four open quests, Relations three other items and the optional cycle scope five. Filter materializes all matching rows first. Current API item reads omit cycleId so scanning the cycle link field often returns none.

| Review | Evidence and proposed change |
| --- | --- |
| Existing code | `tasks.filter(task => !task.done).slice(0, 4)` |
| Recommended code | `for (const task of tasks) { if (!task.done) open.push(task); if (open.length === 4) break }` |
| Expected improvement | If profiling warrants it, collect the first four while summarizing or short-circuit the isolated preview. Apply only to bounded previews. Keep complete traversals for totals and result lists. |
| Change risk | Low. Preserve order, the cap, tap-anywhere completion and empty states. |

<a id="finding-p12"></a>

#### P12 · Low · Toast and day timers do work beyond the visible transition

`src/components/common/Toast.js:11-19`, `src/workspace/hooks.js:4-10`, `src/screens/planning/Planning.js:18-20,39`, `src/components/planning/CalendarPanel.js:45-47`, `src/components/layout/Drawer.js:36-48`

The toast timer is cleared, but cleanup does not stop an already running fade. useToday starts a 30-second interval per mounted caller, including overlapping Calendar consumers and Plan screens that do not use a countdown. The drawer starts a close animation on initial hidden mount.

| Review | Evidence and proposed change |
| --- | --- |
| Existing code | `return () => clearTimeout(t);` |
| Recommended code | `return () => { clearTimeout(t); opacity.stopAnimation() }` |
| Expected improvement | Stop stale fades, skip hidden-to-hidden drawer transitions and consolidate day changes at a focused owner if wakeups warrant it. Keep app foreground correction. Existing interval cleanup on unmount is sound. |
| Change risk | Low. Do not lose tick retriggers, drawer navigation on a real close, or date updates while active. |

### Product quality, maintenance and delivery

<a id="finding-q01"></a>

#### Q01 · Medium · Completed titles and calendar labels have weak contrast

`src/styles/dashboard.js:16,88,91-92,100`, `src/components/work/TaskRow.js:43`, `src/components/planning/CalendarPanel.js:19`, `src/styles/theme.js:4-6`

Computed sRGB contrast for #999 on the cream task row is about 2.80:1. Weekdays in #817888 on the white NeoBox are about 4.22:1. Both are below the normal-text 4.5:1 design target. Completed rows still open. The welcome eyebrow is about 4.00:1 against the canvas.

| Review | Evidence and proposed change |
| --- | --- |
| Existing code | `done: { color: '#999', textDecorationLine: 'line-through' },` |
| Recommended code | `done: { color: colors.muted, textDecorationLine: 'line-through' }` |
| Expected improvement | Reuse muted on cream and white, approximately 4.86:1 and 4.94:1. Keep the line-through as a second status cue. Check large text, active presses and screen readers. |
| Change risk | Low. Verify actual composited backgrounds and Guildboard styling on both platforms. |

<a id="finding-q02"></a>

#### Q02 · Medium · Editor normalization can alter Markdown

`src/utils/editor.js:64-67`, `src/components/editor/MarkdownEditor.js:11-21`, `src/services/api/resourceContracts.js:21,72`, `../StoryOn/backend/src/modules/planning.rs:355-357`

An offline test reproduced this. Open a page starting with indentation or ending in a deliberate newline and save a title edit. The entire body passes through trim before the API receives it. The server accepts the body as supplied.

| Review | Evidence and proposed change |
| --- | --- |
| Existing code | `if (typeof values[key] === 'string') values[key] = values[key].trim();` |
| Recommended code | `if (typeof values[key] === 'string' && !(kind === 'pages' && key === 'preview')) values[key] = values[key].trim()` |
| Expected improvement | Round-trip Markdown verbatim. Use a trimmed copy only for fields whose validation needs it. Test leading spaces, final newlines and blank documents. |
| Change risk | Low. Keep required title validation and document any intended normalization. |

<a id="finding-q03"></a>

#### Q03 · Low · A failed link tap has no feedback

`src/components/editor/Markdown.js:9-13`, `src/utils/markdown.js:13-19`

The rejection is handled but the user gets no explanation when a URL cannot be opened. The inline link recognizer accepts HTTP and HTTPS only.

| Review | Evidence and proposed change |
| --- | --- |
| Existing code | `Linking.openURL(part.url).catch(() => {})` |
| Recommended code | `Linking.openURL(part.url).catch(() => Alert.alert('Could not open link'))` |
| Expected improvement | Keep the link role and report failures without logging a private URL. Add a denied-open test. |
| Change risk | Low. Avoid repeated alerts on rapid presses. |

<a id="finding-q04"></a>

#### Q04 · Low · Home labels creation order as activity

`src/app/index.js:37-41`, `../StoryOn/backend/src/modules/projects/mod.rs:295-310`

The local query orders by creation time. Changing the status of an older item need not surface it here. This list cannot show latest edits or discussions.

| Review | Evidence and proposed change |
| --- | --- |
| Existing code | `tasks.slice(0, 5).map(item => <Tile key={item.id} title={item.title}` |
| Recommended code | `const heading = 'Recently created work'` |
| Expected improvement | Describe the actual order after copy approval, or keep the activity label only with a real activity contract. Do not sort on an absent field. |
| Change risk | Low. Update the current copy assertion in tests/components/render.test.cjs near line 353. |

<a id="finding-q05"></a>

#### Q05 · Low · Production modules still export retired feature helpers

`src/utils/workFeatures.js:1-22`, `src/utils/planningDates.js:26-40,68-74,78-94`, `src/workspace/model.js:48-57`, `tests/legacy/parity.test.js:5,30-34`, `tests/legacy/workspaceStorage.js:2,16-18`, `tests/utils/planningDates.test.js:3-4,45-68`

The release maps omit tests, yet both JS bundles contain identifiers from migration code. Tests import helpers from live modules. The custom-field branch expects releases, which are absent from the live workspace. No current route uses the old rule evaluator.

| Review | Evidence and proposed change |
| --- | --- |
| Existing code | `export function validateCustomValues(fields, type, values, data) {` |
| Recommended code | `import { validateCustomValues } from './customFields.js'` |
| Expected improvement | Move exclusively historical helpers beside legacy tests after approval or retire only unreferenced functions. Retain active date functions and tests. Re-export nothing from live files solely for a retired feature. Measure both bundles again. |
| Change risk | Low to medium. Keep timeline, migration and rule fixtures until their owners confirm retention policy. |

<a id="finding-q06"></a>

#### Q06 · Low · Duplicate service entry points and preview-era fields add maintenance

`src/services/api/resourceContracts.js:68-71`, `src/services/api/remoteWorkspace.js:37-39,61-63`, `src/utils/editor.js:36-44`, `src/screens/work/Work.js:78`, `src/components/work/TaskRow.js:37-44`, `tests/api/backend.test.js:86-88`

The live save branch already sends descriptions. Two delete wrappers are exercised by service tests while actual deletes use the endpoint table. New forms initialize relations and files that createPayload never sends. The service only supplies settings.name so compact is currently false.

| Review | Evidence and proposed change |
| --- | --- |
| Existing code | `async updateDescription(id, description) { return fromApi('items', await api.call('updateItem', { params: { id }, body: { description } })); },` |
| Recommended code | `const itemDefaults = { type: 'Task', status: 'Todo', priority: 'Medium', cycleId: '', moduleId: '' }` |
| Expected improvement | Keep the existing route-derived defaults and remove only verified redundant fields. Choose one deletion path tested through commit. Recheck the compact prop and separate test-only service surface. Preserve previous until the transition tests are reviewed. |
| Change risk | Low. The snippet illustrates only retained fields. Do not drop validation fields, deliberate remote compatibility or coverage. |

<a id="finding-q07"></a>

#### Q07 · Low · Six stylesheet entries have no matching consumer

`src/styles/dashboard.js:48`, `src/styles/shell.js:7,13-17`, `src/components/dashboard/MembersPanel.js:30-35`, `src/screens/management/Team.js:48-59`

The selected role uses styles.selectedRole and styles.roleText. The modal also defines primary, label, input, btn and btnText but renders shared controls. No computed style access to these keys was found.

| Review | Evidence and proposed change |
| --- | --- |
| Existing code | `selectedRoleText: { fontFamily: fonts.bold },` |
| Recommended code | `<Text style={styles.roleText}>{role}</Text>` |
| Expected improvement | Keep the existing rendered code and remove only the six unused definitions after visual checks. No additional theme system is needed. |
| Change risk | Low. Recheck dynamic property usage and role selection styling. |

<a id="finding-q08"></a>

#### Q08 · Low · Two documentation links are stale and Home coverage is overstated

`README.md:50`, `docs/BACKEND_CONTRACT.md:16,36`, `src/services/api/remoteWorkspace.js:6-13`

That file and docs/FRONTEND_PARITY_REVIEW.md are absent from this working tree. The contract describes Home as refreshing all workspace records while the service refreshes six resources.

| Review | Evidence and proposed change |
| --- | --- |
| Existing code | `[endpoint coverage](docs/ENDPOINT_COVERAGE.md)` |
| Recommended code | `[Operation catalogue](src/services/api/endpoints.js)` |
| Expected improvement | Point to live sources using relative paths, describe the six Home resources, and reference current device checks. Update outdated App.js and mobile.html guidance separately if the local skills are maintained. |
| Change risk | Low. Confirm intended documentation scope with the owner. |

<a id="finding-q09"></a>

#### Q09 · Medium · Build and test tooling is available transitively

`tests/components/render.test.cjs:7-11,28-51`, `package.json:23-37`, `jsconfig.json:1-4`

The tests require react-dom and Babel packages outside the declared root dependencies. Typecheck invokes tsc without a declared TypeScript tool. These resolve today through a particular locked dependency tree. The mock renders every FlatList row and bypasses focus and native effects.

| Review | Evidence and proposed change |
| --- | --- |
| Existing code | `const { renderToStaticMarkup } = require('react-dom/server');` |
| Recommended code | `"devDependencies": { "typescript": "6.0.3", "react-dom": "19.3.0", "@babel/core": "7.29.21", "@babel/plugin-transform-react-jsx": "7.29.17", "@babel/plugin-transform-modules-commonjs": "7.29.17" }` |
| Expected improvement | After approval, declare direct tooling at compatible resolved versions alongside existing lint tools, keep React DOM aligned with React, and verify in clean CI. Keep native QA separate from static renders. |
| Change risk | Low to medium. Reconcile the react-dom override and lockfile when changing the manifest. The fragment is illustrative. |

<a id="finding-q10"></a>

#### Q10 · Low · Three native dependencies need a build-level usage check

`package.json:15-20`, `src/screens/work/Board.js:1-5`, `node_modules/expo-router/package.json:343-348,367-378`

Gesture Handler, Reanimated and Worklets have no direct app imports or module entries in either current Metro JS map. Router lists them as optional peers. Installed native code, binary size, autolinking, and build-time plugin usage cannot be decided from JS maps.

| Review | Evidence and proposed change |
| --- | --- |
| Existing code | `"react-native-reanimated": "4.7.1",` |
| Recommended code | `const candidatePackages = ['react-native-gesture-handler', 'react-native-reanimated', 'react-native-worklets']` |
| Expected improvement | For an approved experiment compare a clean control build with variants, examining generated native linkage, Router behavior and install size. Keep Worklets while Reanimated needs it. No JS byte saving is established. |
| Change risk | Medium. Removing optional native peers can break tooling or navigation. No package changes in this audit. |

<a id="finding-q11"></a>

#### Q11 · Medium · Four working routes are untracked

`src/navigation/navigation.js:10-14`, `app.json:25-30`, `src/app/workspaceSection.js:1-25`, `src/app/edit/createOrEditRecord.js:1-17`, `src/app/item/workItemDetails.js:1-16`, `src/app/page/wikiPageDetails.js:1-13`

The old dynamic files are already deleted locally and the replacement route files are untracked. A tracked-files-only commit can ship broken destinations even though local checks succeed. This describes the current delivery state, not a defect in the named routes.

| Review | Evidence and proposed change |
| --- | --- |
| Existing code | `router.push({ pathname: '/workspaceSection', params: { workspaceSection: slug(name), ...params } });` |
| Recommended code | `git ls-files --error-unmatch src/app/workspaceSection.js src/app/edit/createOrEditRecord.js src/app/item/workItemDetails.js src/app/page/wikiPageDetails.js` |
| Expected improvement | Include the intended additions and matching deletions together when approved. Require the tracked-file check and run route smoke tests and exports from the release checkout. |
| Change risk | Low. Do not stage unrelated changes or ignored credentials. Verify old and new links on both platforms. |

## 12. Prioritized optimization plan

Implementation awaits explicit approval. Each batch below can be reviewed and reverted independently. Start with correctness and the release checkout. Re-measure after each performance change.

| Order | IDs | Work and acceptance evidence |
| --- | --- | --- |
| 1 · Release gates | A01, A08, A12, Q11 | Verify deterministic server workspace selection with two memberships, native session isolation and release origin. Verify the four route files in a clean release checkout. No real administrative data for tests |
| 2 · Protect user work | A02, Q02, A04, A06, A07, A09 | Preserve a second draft and Markdown exactly, reject malformed responses safely, reconcile uncertain writes without replay. Verify cap behavior and both promise orders |
| 3 · Reduce calls safely | A03, A05, A10 | Start with notification only. Target one write and one read. Preserve partial data and authentication boundaries. Test failed reads, conflicts and a hung request. Extend invalidation one resource at a time |
| 4 · Reduce visible latency | P01, P03, P04, A11, P02 | Profile on a representative phone. Reuse same-day labels, window the largest lists, group by project ID and remove repeated avatar scans. Prove identical visible outcomes |
| 5 · Optimize only where traces justify it | P05, P06, P07, P08, P10, P12 | Compare typing, gestures, toast-only commits, retained detail memory, calendar selection and timer activity on the same build type |
| 6 · Accessibility and release maintenance | Q01, Q03, Q04, Q09 | Verify contrast, denied links, truthful headings and clean tool resolution. Include accessibility checks before rollout even if lower-priority speed work is deferred |
| 7 · Small cleanup and optional experiments | P09, P11, Q05, Q06, Q07, Q08, Q10 | Keep readable loops unless costs matter. Isolate retired helpers, remove verified unused keys, repair references and compare native builds before package decisions |

**First mobile performance change after approval.** Add an offline regression for notification read plus a failed follow-up. Change only that reconciliation branch, preserve the rest of the snapshot and confirm the count falls from 11 to two in the same mock. Do not send the mutation a second time. Keep broad reloads for server cascades until tests identify safe dependencies.

## 13. Testing and benchmarking requirements

### Checks executed

Windows x64, Intel Core i5-12450HX, Node v24.19.0, installed CLI, offline project commands, Expo telemetry disabled. No package installation, fix mode, live API calls, Postman replay, native project generation or remote build.

| Command or probe | Recorded result |
| --- | --- |
| `npm.cmd run lint -- --no-cache` | Exit 0. No diagnostics |
| `npm.cmd run typecheck` | Exit 0. Runs `tsc --noEmit -p jsconfig.json` |
| `node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON --test` | 66 passed, 0 failed, 0 skipped, 0 cancelled. Runner duration 1,539.7 ms. Warning suppression affects the module-format message |
| `npm.cmd ls --offline --all --json` | Exit 0, no reported dependency problems |
| Operation parity | 42 HTTP method/path pairs checked against the fixture and the available sibling router. This does not validate every deployed payload |
| Installed Expo CLI export | Both native targets passed. The sandbox denied the first Hermes compiler invocation. The authorized retry succeeded. The separate JS diagnostic export with source maps succeeded too |

The generated exports live in fresh system temporary directories outside the repository. No existing build output was overwritten or deleted. For a comparable repeat use fresh output paths, the same environment, dependency lock and CLI. Set `EXPO_OFFLINE=1`, `EXPO_NO_TELEMETRY=1`, `EXPO_NO_DOTENV=1`, `CI=1` and `EXPO_PUBLIC_API_ORIGIN=https://audit.invalid`. The commands below are examples for a later measurement run. Use a different unique directory for each export.

```powershell
$hermesOut = Join-Path ([System.IO.Path]::GetTempPath()) ([guid]::NewGuid().ToString('N'))
$jsOut = Join-Path ([System.IO.Path]::GetTempPath()) ([guid]::NewGuid().ToString('N'))
& .\node_modules\.bin\expo.cmd export --platform android --platform ios --output-dir $hermesOut --max-workers 2
& .\node_modules\.bin\expo.cmd export --platform android --platform ios --output-dir $jsOut --max-workers 2 --no-bytecode --source-maps
```

Read `metadata.json` for each bundle path. Sum referenced asset sizes per platform and inspect indexed source-map sections for imports. Use [Expo bundle analysis](https://docs.expo.dev/guides/analyzing-bundles.md) for attribution. Keep maps private. Bundle construction time is unrelated to startup latency.

### Measured service-call counts

An in-memory `api.call` recorded operation names while exercising the existing createAccountService, restoreSession and createRemoteWorkspace. It supplied a valid user, a one-item list, empty remaining lists and numeric analytics. Each count resets between actions. The test omitted web-only providers and any separate health check. These are service invocations. Actual request retries by intermediaries, TLS time, payload sizes and network latency were not measured.

| Action | Calls | Breakdown |
| --- | ---: | --- |
| Restore a signed-in account | 11 | Current user plus nine resource lists and analytics |
| Register | 1 | Register only |
| Explicit login and restore | 12 | Login plus signed-in restoration |
| Fresh automatic Home refresh | 0 | Freshness gate |
| Manual Home refresh | 6 | Items, projects, members, cycles, analytics, notifications |
| Mark one notification read | 11 | One mutation plus ten workspace reads |
| Change item status without loaded discussion | 11 | One move plus ten workspace reads |
| Append one comment | 13 | One create plus ten workspace reads plus comments and subtasks |
| Notification read with failing pages reload | 11 | All reads dispatched. Error carried mutationCommitted. No replay |

### Measured host CPU and static render samples

The table shows **elapsed milliseconds per call**, measured with performance.now on Node. Each operation had five warm-ups, one explicit GC before sampling and 30 timed calls. Median is the midpoint of sorted samples 15 and 16. P95 is nearest-rank sample 29. These are one-run observations with possible JIT, garbage collection and host scheduling noise. They do not establish a phone speedup.

| Operation | Small median | Small p95 | Large median | Large p95 |
| --- | --- | --- | --- | --- |
| summarize, repeated deadline | 4.0465 | 5.3629 | 48.9759 | 68.8876 |
| summarize, no deadline | 0.0393 | 0.0976 | 1.9084 | 2.8880 |
| groupedWork, Project | 0.0260 | 0.0409 | 2.4282 | 3.4220 |
| prepareEditorValues, collision chain | 0.0027 | 0.0294 | 1.3117 | 1.7419 |
| Home, mock markup | 3.2409 | 26.6278 | 42.8097 | 47.4750 |
| Team, mock markup | 1.9606 | 2.4425 | 39.5827 | 44.3515 |

- **Fixtures.** Start with `tests/fixtures/workspace.js:2-24`. Small uses 100 items, 10 projects and 20 active members. Large uses 1,000 items, 500 projects and 500 members. Cycle through the six template items. Give every row a distinct ID and use index modulo project/member count for assignments. Set project names to Project plus index, names to Person plus index, and keys to A, A1, A2 and so on. Leave other fixture collections unchanged. The collision probe submits a new project named A. This intentionally stresses key collisions.
- **Dates.** Keep the fixture date 2027-01-01 on all rows for the first case, then substitute empty deadlines for the second. Compute the no-date array before timing. No analytics override is supplied. The comparison isolates the deadline branch under duplicate dates. Dropping dates is not a proposed change. Repeat with evenly distributed dates and actual server-shaped analytics before selecting an optimization.
- **Rendering.** Used the existing test prelude in memory from `tests/components/render.test.cjs:1-90`, excluding the test cases, with default Node environment, mocked Android at 390 × 844 and font scale 1. Reset the fixture, precompute summary outside the timer, render Home and then Section with workspaceSection set to team and canManage true. The render helper produces and checks static HTML. React effects, native views, layout, real FlatList virtualization, gesture timing and context commits are absent.
- **Memory.** One post-run Node sample was 268,746,752 bytes RSS and 82,694,680 bytes heap used. It includes the compiler, module cache, fixtures and HTML. App memory and leaks require separate device measurements. The high small-Home p95 illustrates why these samples should be repeated instead of used as release budgets.

### Native evidence still required

No adb command was available on PATH, no instrumented phone session was present and no signed release package was inspected. The following is a future protocol. Use the [Expo debugging and profiling tools](https://docs.expo.dev/debugging/tools.md) to diagnose render causes and the [React Native performance guide](https://reactnative.dev/docs/performance) for interpreting JS and UI work. Use release-equivalent EAS builds for user-visible timing and size. A development build with profilers can explain a cause separately.

| Metric | Reproducible measurement | Record before and after |
| --- | --- | --- |
| Cold and warm startup | Same lower-memory Android and supported iPhone, force-stop between cold launches, separate signed-out, signed-in and slow network. Use Android system startup traces and iOS Instruments App Launch. Mark first visible and first usable Home | At least 20 runs per scenario, median and p95, separating font wait, session check, collection fetch and first render |
| Component duration and frequency | React DevTools Profiler on a profiling-capable build. Record idle, one identical toast, one completion, one letter, one day tap, one drag and one background/foreground transition | Commit counts, affected components, render durations, whether unchanged lists rerendered |
| JS and UI frames | Repeated 30-second Team flings, horizontal campaign swipes and edge drags with the same fixture. Compare JS samples and UI frame traces using Android Studio/Perfetto and Xcode Instruments | Refresh rate, JS stalls, UI frame-time percentiles, dropped frames, interaction duration. Frame budgets are 16.67 ms at 60 Hz and 8.33 ms at 120 Hz |
| Navigation | Timestamp a tap and first usable destination or transition completion. Repeat Home → Team → Work → item → Back, drawer close and legacy deep links | Median and p95 per route, warm versus cold data, stack depth, requests per navigation |
| Memory | Take baseline snapshots after warmup, then after 20 and 50 unique item visits, return Home and sign out. Allow equivalent idle periods, repeat twice and compare retained objects | JS heaps, Android process memory, iOS allocations, native view counts, intervals, listeners, post-logout data retention |
| Package size | Compare matched signed EAS artifacts. Inspect Android App Bundle device splits with APK Analyzer or bundletool and iOS thinned size reports for the same devices | Download, installed and native library bytes separately, identical ABI and architecture, maps and temporary disk output excluded |

### Required acceptance scenarios

1. Use a disposable staging tenant only after authorization. Cover two memberships with different admin roles and join orders, matching project keys, role loss and changed active workspace. Verify the target on the server and check both workspaces afterward. Keep these tests offline until the server owner confirms isolation.
2. Exercise registration → sign-in screen → force quit → reopen → explicit login → expiry → login as a second account → logout → reopen on Android and iOS. Verify no protected data appears between identities. Test incorrect passwords, unavailable API, HTTPS configuration and native cookie persistence.
3. Use deferred in-memory promises for a slow read, out-of-order item requests, simultaneous refresh and save, double tap, late 401, aborted navigation, a failed follow-up after mutation, and an ambiguous create response. Assert no duplicate write, no wiped second draft, coherent counts and retry of reads only.
4. Cover zero, one and capped collections, 499/500/501 discussions, 999/1,000/1,001 items, repeated name and ID ambiguity, null metrics rows, invalid dates and labels, completed and reopened quests, unchanged Markdown, long text, date rollover and daylight-saving changes. Keep API cap modeling in the stub.
5. Verify current routes plus old rewrites on a clean checkout. Exercise keyboard submit, Android Back, iOS swipe-back, pull refresh, drawer sequencing, Board Move and drag cancellation. With VoiceOver and TalkBack, inspect selected and disabled states, focus return, role announcements and any clipping at larger font scales and narrow widths.
6. Compare each change to a matched baseline. Reject data loss, incorrect workspace targeting, duplicate writes, new crashes or broken interactions regardless of speed. Agree numerical production thresholds from device evidence before claiming a speed improvement.

## 14. Production readiness verdict

**Not approved for production on current evidence.** Local checks and both platform exports passed. The server selection mismatch is a release blocker for multi-workspace administration. Separate native login, reliable reconciliation, safe drafts, invalid responses and a reproducible release checkout need verification. No physical-device or signed-package result is available.

The current architecture is usable for the next iteration. Retain the tests, shared controls and named routes. Protect data and reduce unnecessary calls before considering dependency removal or smaller styling changes. All implementation work remains pending approval.
