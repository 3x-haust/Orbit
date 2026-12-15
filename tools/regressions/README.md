# File tools regression

Build the Debug app, then run:

```sh
bash tools/regressions/run-file-tools-tests.sh \
  /tmp/orbit-files-build/Build/Products/Debug /tmp/orbit-files-tests
```

The runner imports the real Debug module without starting the app delegate and
makes every fixture itself (PNG, JPEG with GPS/EXIF, text PDFs, RTF, an H.264
clip, a stereo tone) in a fresh scratch folder. Outputs are decoded again with
ImageIO, PDFKit, AppKit's text system or AVFoundation, never trusted by name.

It covers the ring menus for each file kind, ring and tab hit-testing, the drop
path through `FileDropView` with a stand-in dragging session (copy accepted, a
move-only drag refused, Shift and tab hover flipping Convert/Tools, the progress
card's result), every conversion (image formats, pictures → one PDF, PDF → JPG,
PNG, TXT, DOCX, RTF, documents → DOCX/TXT/HTML/ODT/paginated PDF, video → MP4,
GIF, M4A, audio → M4A/WAV/AIFF), the one-step tools (compress, metadata
removal, PDF split/merge, mute), name collisions, untouched originals,
cancellation, and the crop/background/redact renderers.

`ORBIT_FILE_TEST_FILTER` takes a regular expression to run only matching tests,
for example `ORBIT_FILE_TEST_FILTER='PDF|crop'`.

Not covered: Shift arriving through the global event monitor during a real
Finder drag, and pointer handling inside the crop and redact windows. Check
those by hand: drag a file in Finder, press Shift, press Shift again, drop.

# Clipboard regression

Build the Debug app with testability enabled, then run the native regression:

```sh
bash tools/regressions/run-clipboard-tests.sh \
  /tmp/orbit-clipboard-build/Build/Products/Debug /tmp/orbit-clipboard-tests
```

The runner imports the Debug module with `@testable import Orbit`, without
starting the app delegate. It links `Orbit.app/Contents/MacOS/Orbit.debug.dylib`
by default. For builds that provide a separately linked test library, set
`ORBIT_TEST_LIBRARY=/absolute/path/to/libOrbitTests.dylib` before the command.
A logged-in macOS desktop is required for the named pasteboard.

The 86 assertions cover scalar/grapheme preview boundaries (including a single
1 MiB grapheme), unchanged small previews and footnotes, bounded code/host/size
metadata, old JSON decoding without new fields, polling and classification,
duplicate identity and pin preservation, own-write suppression, exact-byte
normal/plain copying, full-payload tail search, kind/pin filtering, view-model
navigation, and asynchronous save/reload. Large fixtures are each 1 MiB.
Correctness checks have no performance thresholds; saving polls for the expected
snapshot with a two-second deadline rather than waiting a fixed delay.

Only a uniquely named `NSPasteboard` and a unique history directory under the
supplied scratch directory are used. The general pasteboard and real clipboard
history are never accessed. History limit, ignored apps, and pause state are
overridden in the volatile argument domain and restored afterward; persistent
preferences are not changed. Scratch histories remain available for inspection.
These fixtures cover strings only: the injected history URL does not relocate
image/RTF attachments, which still use Orbit's Clips directory. Attachment tests
must isolate that directory separately before using this runner.
Repeat the same command three times to check repeatability.

# OCR regression

```sh
bash tools/regressions/run-ocr-tests.sh /tmp/orbit-ocr-tests
```

The standalone runner compiles the production OCR source without launching Orbit.
Each error case runs in its own process and replaces only Vision's `perform`
method: callback error plus thrown error, callback error alone, thrown error alone,
and a successful callback followed by a thrown error. It checks error identity,
request settings, background execution, and real recognition after a failure.
Real Vision checks cover English line order, Korean, a blank image, and concurrent
requests. Images are generated locally; no clipboard, network or installed app
state is used. A continuation trap makes the runner exit unsuccessfully.

# Capture reference regression

Build the Debug app, then run the native capture-reference tests:

```sh
xcodebuild -project Orbit.xcodeproj -scheme Orbit -configuration Debug \
  -derivedDataPath /tmp/orbit-reference-build CODE_SIGNING_ALLOWED=NO build
bash tools/regressions/run-capture-reference-tests.sh \
  /tmp/orbit-reference-build/Build/Products/Debug /tmp/orbit-reference-tests
```

The runner imports the app's Debug module without starting its app delegate.
It uses a generated image and temporary files, restores the clipboard, and
intercepts translation requests locally. A logged-in macOS desktop is required.
Coverage includes preview → pin → unpin, independent references, opacity bounds,
control-bar placement and Escape recovery, real Vision OCR, translation input and
clipboard preservation, recognition failure, and closing during recognition.
`--interactive` on the compiled runner opens a writing desk and the real capture
preview for UI checks. The controls' mouse-event flags are checked automatically;
physical click delivery to another app, multiple displays and fullscreen Spaces
need an interactive check.

# Still window recording regression

Records a window that changes for 2 s and then stays still for 4 s, once plain and
once with click rings (painted frames), and checks the video track runs until the
recording was stopped instead of ending at the last change:

```sh
xcodebuild -project Orbit.xcodeproj -scheme Orbit -configuration Debug \
  -derivedDataPath /tmp/orbit-notch-build CODE_SIGNING_ALLOWED=NO build
bash tools/regressions/run-recording-still-window-tests.sh \
  /tmp/orbit-notch-build/Build/Products/Debug /tmp/orbit-still-results
```

It needs a logged-in desktop and Screen Recording permission (exit 2 means
unavailable, not a pass), records only its own gray window without sound, and
keeps the videos in the result directory.

# Notch recording regression

Build the Debug app (including Swift type checking), then run the native regression:

```sh
xcodebuild -project Orbit.xcodeproj -scheme Orbit -configuration Debug \
  -derivedDataPath /tmp/orbit-notch-build CODE_SIGNING_ALLOWED=NO build
bash tools/regressions/run-notch-recording-tests.sh \
  /tmp/orbit-notch-build/Build/Products/Debug /tmp/orbit-notch-results
```

The runner imports the app's Debug module/dylib and starts only its notch, recorder
and keep-awake services in a separate process; it does not launch the app delegate
or alter the installed app's preferences. A logged-in macOS desktop and Screen
Recording permission are required (exit 2 means unavailable, not a pass).
It records a blank window with microphone and system audio output disabled,
keeps videos in the result directory, and releases its own power assertions.
It never enables closed-lid mode or uploads anything. Append `--screenshots`
for window-only UI evidence. Screenshot failures fail that run separately from
the behavioral assertions; ScreenCaptureKit can return error -3811 even before
recording starts. Omit the flag for repeatable behavioral regression runs.

`debugRoom` controls only the menu-bar space measurement to reproduce a crowded
bar without rearranging the user's status items. It uses the real asynchronous
measurement result path. A suspended older measurement completes after a newer
one to verify that cancellation prevents stale results from overwriting it.
The real SwiftUI view, recording start/stop/discard and IOKit power assertions
are exercised. Space stays crowded during `finishing` and is freed only at `idle`,
so restoration must include a measurement after recording teardown, not just when
`isRecording` becomes false. Coverage also includes recording priority, preserving
the original session, deadline and assertion IDs, switching awake off during
recording, starting with awake off, and the timer fallback. Real menu-bar layout timing across displays
still needs a manual check. The existing debug animation speed is accelerated
for stable screenshots; this does not test the spring animation itself.

# Issues #14–#21: validation and publication handoff

## Baseline and ownership

Read all eight issues and their comment state. #14–#19 used the requested public
API; #20/#21 and their empty timelines used GitHub's web issue data after API
rate limiting. Current job worktree started clean at remote main
`996f0a5269b1d3a46398a66b078d1d17f9775011` (1.4.6, build 17, PR #43).
Inspected prior local attempts `8177e47` and `26c86af`; reworked their fixes in
this isolated job worktree. Do not publish those branches as additional PRs.
`git ls-remote` still showed that main SHA, no work branches for these attempts,
and no v1.4.6/v1.4.7 tags. GitHub's PR list showed **0 open PRs**; latest release
redirected to **v1.4.5**. Source version prepared here: **1.4.7 (18)**, not a release.

| Issue | Change and coverage |
| --- | --- |
| #14 | Reserve existing split sets, including orphan/case-equivalent volumes. Unique staging and exclusive atomic rename refuse late whole-file/part collisions. Roll back only owned parts and retain the complete archive on split failure. Tests preserve old volumes and round-trip both backups, exercise late collisions, cancellation, the 9999-part limit and optional UI-sized 25 MB splitting. Four-digit volumes are recognized by the reader and app. |
| #15 | Reject normalized/Windows-transformed collisions before writing, including directory, case, punctuation and NFC collisions. Explicit error instead of merging directories or losing data. Test opt-out preserving both contents and disappearing-source failure; source/read/write failures no longer silently succeed. |
| #16 | All five bare currency symbols (also with whitespace) safely return no answer. |
| #17 | Filter the metadata directory, not prefix-only files or an ordinary file named exactly `__MACOSX`; test all three. |
| #18 | Support leading signs; reject incomplete/non-finite amounts. Test negative/positive temperature results and signed amounts. |
| #19 | Preserve 30-/45-minute and sub-hour offsets, whole hours and zero; Korean translations included. |
| #20 | Retain PR #33's existing theme-change window sizing fix. Remove the independent horizontal metadata height cap for small covers. Fitting-size/hover/anchor tests added. **Original Stage Manager photo is not independently reproduced or visually verified; do not claim this issue fully verified/closed yet.** |
| #21 | Claim a per-account OS lock before services/status items. Bounded acknowledged/idempotent document/window handoff, owner-exit takeover and explicit timeout. Queue late document events while handoff runs; ignore handoffs before service readiness/during shutdown. Language restart waits for exit/lock release. Debug test checks conflicting lock descriptors; real process/GUI checks remain required. |

No new dependencies/services. Name validation is O(entries), splitting uses a
bounded 4 MiB buffer and at most 9999 volumes. Lock descriptors are CLOEXEC,
NOFOLLOW, ownership/type/permissions checked, including the containing directory.
Never unlink the lock. Handoff retries for five seconds and remembers 256 IDs.
Distributed notifications use the existing local-session convention, not an
authenticated IPC/security boundary against malicious same-user processes.

## Checks actually observed here (Linux)

- `python3 -u tools/i18n.py`: passed (after an initial 120-second timeout,
  rerun with sufficient local budget); 316 settings entries, 61 actions,
  4208 catalog keys, 2800 Korean translations.
- `python3 tools/regressions/check-metadata.py`: passed (JSON/plists, 11
  translations/format arguments, version agreement, Xcode references/delimiters,
  relaunch/runner shell syntax). **Not Swift compilation.**
- `git diff --check`: passed.
- Archive runner: exit 2, explicit macOS-required diagnostic; **no Swift tests ran**.
- `swiftc`/Swift unavailable. `xcodegen` and `xcodebuild`: command not found
  (exit 127). **No successful native build, signing or GUI check.**

## Native acceptance gates (not performed here)

```sh
python3 tools/regressions/check-metadata.py
bash tools/regressions/run-archive-tests.sh
bash tools/regressions/run-archive-tests.sh --large
xcodegen generate
python3 tools/i18n.py
xcodebuild -project Orbit.xcodeproj -scheme Orbit -configuration Debug \
  -derivedDataPath build-issues -disableAutomaticPackageResolution \
  ONLY_ACTIVE_ARCH=NO CODE_SIGNING_ALLOWED=NO build
git diff --check
```

In a logged-in disposable macOS account, launch the Debug app, then:

```sh
swift -e 'import Foundation; DistributedNotificationCenter.default().post(name: .init("com.lyu.orbit.debug"), object: "issues-selftest")'
```

Require a fresh `issues-selftest: 0 failed` in `~/Library/Logs/Orbit/perf.log`.
Run the existing `widget-themes` hook too. Manually test English/Korean launcher,
Asia/Seoul `india time`, Stage Manager on/off, all themes, smallest cover/largest
text, hover, display edges/Spaces and the reported title/artist; record screenshots
and style/OS settings. Fitting-size tests alone do not prove complete glyphs.
Repeated Finder/Dock, `open -n`, direct executable, app-copy and simultaneous
launches must give one owner/status-item set and deliver every document request.
Test owner exit during handoff, crash/relaunch, hung owner (timeout, no duplicate
services), language restart, closed-lid restoration and updater restart.

## Publication gates for Metamong

No commits, pushes, PRs, merges, releases or Discord messages were made here.
Current protection/rules API verification was rate limited; previous attempt
reported `main.protected: false`. No `.github` workflows exist in this checkout.
**Do not infer green CI or effective protection. Do not merge until verified.**
Metamong must recheck remote PRs/versions, active branch protection and required
green native checks, obtain independent review and separate merge execution
approval, and never self-approve or push main/an existing PR head. Every new
commit must include `Co-authored-by: 유성윤 <94370559+3x-haust@users.noreply.github.com>`.
README requires signed, not notarized releases for Apple silicon and Intel;
Release also requires the verified Tavi helper and real signing identity.
Preserve source/tag/version/artifact identity, checksums, clean-install and both
architecture startup evidence. Report actual PR URL, merge SHA and published
version/assets to the original Discord channel only after remote confirmation.

# Tavi regression

Build the Debug app, then run:

```sh
xcodebuild -project Orbit.xcodeproj -scheme Orbit -configuration Debug \
  -derivedDataPath /tmp/orbit-tavi-build CODE_SIGNING_ALLOWED=NO build
bash tools/regressions/run-tavi-tests.sh \
  /tmp/orbit-tavi-build/Build/Products/Debug /tmp/orbit-tavi-tests
```

The runner imports the app's Debug module and reads Tavi's state on this Mac
without changing it. It checks that Orbit treats Tavi as added exactly when Text
Input Sources reports it enabled, and doesn't ask for an enabled Tavi to be added
again. Exit 2 means Tavi isn't registered on this Mac (not a pass).

# Fan helper regression

Run `bash tools/regressions/run-fan-controller-tests.sh` to exercise the helper's
fan controller with in-memory SMC registers and a simulated retry queue. This
works without a Debug build or administrator access. The runner covers both
`Md` and `md`, startup with a stale `Ftst`, two fans sharing the flag, rejected
writes, cancelled retries, thermal overrides and lease expiry. It never links
the IOKit backend or touches the machine's fan settings.

Build the Debug app, then run:

```sh
xcodebuild -project Orbit.xcodeproj -scheme Orbit -configuration Debug \
  -derivedDataPath /tmp/orbit-fan-helper-build CODE_SIGNING_ALLOWED=NO build
bash tools/regressions/run-fan-helper-tests.sh \
  /tmp/orbit-fan-helper-build/Build/Products/Debug /tmp/orbit-fan-helper-tests
```

The runner imports the app's Debug module and checks when Orbit registers its
privileged helper again at launch: when the running helper is older, or when
macOS can no longer verify it because an update replaced its binary (every call
then fails and closed-lid mode falls back to the password prompt). It also
replaces a legacy helper that rejects the new app identity: an isolated,
anonymous XPC listener reproduces the interrupted handshake returned by macOS.
The listener rejects two consecutive handshakes on the same connection. A
current or newer helper, a slow response, an unrelated error domain, and an
invalid connection alone do not trigger replacement. No installed helper,
system sleep settings, or user preferences are changed by this runner.

`python3 tools/regressions/run-fan-helper-startup-tests.py` compiles the production
recovery, version probe, fan commands, removal, and connection methods with
isolated service and XPC stand-ins. The fan scenarios exercise the upgrade
from version 4, an outdated replacement, cancellation during upgrade and
both fans returning to automatic when one target is refused.

The other scenarios cover transient interruption without
replacement, persistent rejection, an older helper, concurrent battery startup,
stale enabled registration with unregister/register errors, approval after a
failed recovery, timeouts, delayed invalidation, explicit removal during recovery,
fan callbacks overwriting shared errors, silent or outdated replacements
without duplicate registration, and closed-lid mode after a failed launch
recovery: one more recovery attempt per session, shared by concurrent toggles
(including one whose probe is rejected only after the retry has finished)
and skipped for a helper that already supports closed-lid mode (before or
during the retry) or is being removed, battery control reconnecting after it succeeds, then an immediate
password fallback instead of a two-second wait on each toggle, and a single
probe deadline once the retry is spent and the helper stops answering (one
fresh handshake, without registering again, when it is only relaunching or
the cached connection is invalid). Append scenario names to run a focused subset,
for example `python3 tools/regressions/run-fan-helper-startup-tests.py fan-error-race`.
These runners leave Orbit and the installed system service alone.

# Runner regression

Build the Debug app, then run:

```sh
xcodebuild -project Orbit.xcodeproj -scheme Orbit -configuration Debug \
  -derivedDataPath /tmp/orbit-runner-build CODE_SIGNING_ALLOWED=NO build
bash tools/regressions/run-runner-tests.sh \
  /tmp/orbit-runner-build/Build/Products/Debug /tmp/orbit-runner-tests
```

It checks where the menu bar percentage turns from green to orange to red:
60% and 80% for CPU and GPU, 80% and 95% for memory. The status card that opens
from the runner takes its colors from the same place, and both go plain when the
"Color by usage" switch is off.

It also puts a real runner in the menu bar (a logged-in desktop is required).
It gives the new item the dark menu bar's look before macOS has laid it out in
the bar, as at launch, and checks the runner doesn't take the grey a template
comes out in then, but the bar's own color once it's there. It flips the item
between DarkAqua and VibrantDark, as macOS 27 does each time it redraws the
bar, and checks the runner doesn't measure its color again (a template drawn
mid-flip can come out opaque grey), while a switch to the light bar still
makes it measure again. Then it fades its
button while the menu bar's appearance changes back, as when waking from sleep,
and checks the runner is back at full color once the fading ends.

# Menu bar hidden icons regression

Build the Debug app, then run:

```sh
xcodebuild -project Orbit.xcodeproj -scheme Orbit -configuration Debug \
  -derivedDataPath /tmp/orbit-menubar-build CODE_SIGNING_ALLOWED=NO build
bash tools/regressions/run-menubar-removal-tests.sh \
  /tmp/orbit-menubar-build/Build/Products/Debug /tmp/orbit-menubar-tests
```

It reads app locations the way MenuBarAgent's tracked list holds them: an app
bundle, a binary inside one, a file reference URL and file URLs with no path.
None may raise an exception or loop forever. It also checks that Orbit's own
icons are never taken for an app whose switch Orbit turns off, and that what an
earlier build kept is listed once per icon: an icon whose label changed under one
entry, an app that isn't running not at all. Nothing is written to
MenuBarAgent's settings.

# Notch Folder tab regression

Build the Debug app, then run:

```sh
bash tools/regressions/run-notch-folder-tests.sh \
  /tmp/orbit-notch-build/Build/Products/Debug /tmp/orbit-notch-folder-results [--screenshots]
```

The runner imports the Debug module without starting the app delegate. Settings go in the
volatile argument domain of its own process, so the installed app's preferences are untouched.
It makes a folder of pictures with known creation dates (plus a text file, a hidden file and a
subfolder) in the result directory and checks: no Folder tab without a folder, the tab after
Home with one, a hover open landing on it when "Tab when it opens" is Folder, the listing
(hidden files left out, newest first), empty and missing folders, Quick Look thumbnails, the
file URL a tile's drag hands over, and that a tile dragged across the notch neither switches to
the Shelf nor gets shelved while a file from elsewhere still does. `--screenshots` writes the
open notch window (`notch-folder.png`).

Not covered: a real drag from the notch into another app. Check by hand: pick a folder on the
Notch page, point at the notch, drag a thumbnail into Finder or a browser upload field.

# Menu bar calendar clock regression

Build the Debug app, then run:

```sh
bash tools/regressions/run-calendar-tests.sh \
  /tmp/orbit-calendar-build/Build/Products/Debug /tmp/orbit-calendar-results
```

The runner imports the Debug module without starting the app delegate. Settings go in the
volatile argument domain of its own process, so the installed app's preferences are untouched.
It checks which formats show seconds (an `s` outside quoted text, only in a custom format),
then puts the real calendar status item in the menu bar with a custom format and reads its
text every quarter second: a format with `ss` changes every second and matches the clock,
switching formats the way the Calendar page does moves between second and minute updates.
With `HH:mm:ss` it reads the item's width for eleven seconds: it must not change as the digits
do, or the menu bar items beside it shift every second (#89).
It then opens the real Menu Bar settings page and changes the stored format under it, so its
`@AppStorage` change handler is what starts the second updates. Those settings go in the
runner's own defaults domain (not Orbit's) and are removed afterward. It writes two pictures of
the status item a few seconds apart (`calendar-seconds-*.png`) and the page (`menu-bar-page.png`).

# Bundle ID and updater regression

Build Debug, then run:

```sh
bash tools/regressions/run-updater-tests.sh \
  /tmp/orbit-update-build/Build/Products/Debug /tmp/orbit-update-tests \
  /tmp/legacy/Orbit.app /tmp/new/Orbit.app
bash tools/regressions/run-fan-helper-tests.sh \
  /tmp/orbit-update-build/Build/Products/Debug /tmp/orbit-update-tests
```

The optional last two arguments are real signed app bundles: the legacy
`com.lyu.orbit` app and `dev.3xhaust.Orbit`, both signed by team `UM52UU4B7L`.
They are read-only fixtures. Without them, signature and helper-client checks
are not run. The runner imports the real Debug module without launching the
app delegate. It checks stable release selection independently of GitHub's
`latest` marker, numeric version order, draft/prerelease exclusion, missing
assets, accepted/rejected app IDs, and the fan helper's client requirement.
Preferences are migrated between unique test domains and removed afterward;
Orbit's own settings and files are untouched. Existing new-domain values win,
reset preferences are not resurrected, and the legacy domain is unchanged.

This does not replace a real two-hop update through download, replacement and
relaunch. That check must use a disposable macOS account because both app IDs
share Orbit's storage and single-instance lock. See `docs/releasing.md` for the
legacy release route that must stay available.

# Hot corners regression

Build the Debug app, then run:

```sh
xcodebuild -project Orbit.xcodeproj -scheme Orbit -configuration Debug \
  -derivedDataPath /tmp/orbit-corners-build CODE_SIGNING_ALLOWED=NO build
bash tools/regressions/run-hot-corners-tests.sh \
  /tmp/orbit-corners-build/Build/Products/Debug /tmp/orbit-corners-tests
```

The runner imports the app's Debug module and asks which corner the pointer is in
on display layouts given as frames, so no display or pointer on this Mac is used.
It covers the four corners of one display, an edge with no corner, displays side
by side (the shared edge has no corners), and a display whose top-left corner
touches the laptop's bottom-right one diagonally: each of those two corners must
be its own display's corner, or the bottom-right corner runs the top-left action.

Not covered: the pointer's dwell and the corner's action. Check by hand: set one
corner to an action and the others to Nothing, then rest the pointer in each.

# Launcher app search regression

Build the Debug app, then run:

```sh
bash tools/regressions/run-launcher-app-search-tests.sh \
  /tmp/orbit-launcher-build/Build/Products/Debug /tmp/orbit-launcher-tests
```

The runner imports the Debug module and searches the launcher the way it runs on
a Korean Mac (the test program declares Korean, so Home.app shows as "홈"). Each
app must come up under its Finder name, its English bundle and file names
("home", "kakao", "hwp") and its Korean initials ("ㅋㅋㅇㅌ"). Apps that aren't
installed on the machine are skipped, not failed.

# Capture save folder regression

Build the Debug app, then run:

```sh
xcodebuild -project Orbit.xcodeproj -scheme Orbit -configuration Debug \
  -derivedDataPath /tmp/orbit-save-build CODE_SIGNING_ALLOWED=NO build
bash tools/regressions/run-capture-save-folder-tests.sh \
  /tmp/orbit-save-build/Build/Products/Debug /tmp/orbit-save-tests
```

A generated screenshot goes through `CaptureService.finish` with the save folder
set to a fresh scratch folder (Korean name). With "Save to folder" on it checks
the copy lands there and matches the stored capture; with it off, that nothing is
written there until Save is pressed. It also checks that saving a file already in the save folder keeps
it, and that trashing a capture takes its saved copy too, including a delete in the
capture library, after which the capture must not come back on reload. The capture's own file
is written to Orbit's Captures folder and moved to the Trash at the end.

`/tmp/orbit-save-tests/capture-save-folder-tests --live <folder>` takes one real
full-screen capture with `CaptureService.start(.screen)` into `<folder>`; the
terminal needs Screen Recording permission. Hotkeys and the selection overlay of
the running app are not exercised.
