# English 2 Bac — تانية بكالوريا

## Handoff (book-v2 branch)

**Done on this branch**
- `data.js` rebuilt from the Gem 2027 Part One extraction: 5 units, 20 lessons, each lesson with its own word list and its own grammar. 1,109 words, 93 grammar topics, 378 explanation rows. English and Arabic verbatim from the extraction TSVs. The old 205 words are gone.
- `app.js` / `app.css`: unit → lesson list → lesson (words + grammar) → grammar topic (rows). Logo in the header. `AUD` prefix keeps one app.js working both in the APK (`audio/`) and on the web (flat).
- All 1,109 word clips (`w-<unit>-<lesson>-<index>.mp3`, 24 kHz mono 64 kbps) are on this branch.
- App icon replaced with the new artwork (`/workspace/logo/source.jpg` in the build machine; `logo.jpg` here for the header).

**Pending**
- Grammar audio. 93 topics → the 7 long ones were split into `-1`/`-2`, so expect **100 clips** named `g-<unit>-<lesson>-<topic>.mp3` plus `-1`/`-2` suffixes. When they arrive, `data.js` must be regenerated with the matching `audio` values (it currently expects the 93-clip scheme).
- Leftover: 220 old mp3 files from `main` are still in this branch (unused by the new data). They need deleting before the merge.

**Blocker — the APK cannot be pushed from this machine**
- APK v1.5 is built: versionCode 6, **34,416,830 bytes**, md5 `c6fe764852e6f812139b18a96fde0d0a`.
- The cloud-browser upload tool refuses any file over **25 MiB**, and there is no git client with an account token on the build machine, so the APK could not be uploaded here. The `English2Bac.apk` on this branch is still the old 13 MB v1.4.
- `main` is untouched and still serves v1.4 (working). Do not merge this branch into `main` until a matching APK is uploaded — otherwise the site's download button serves the old build.

**Next step that unblocks it:** push the APK with an authenticated git/token or the release-asset API from an agent that has one, then merge `book-v2` → `main` and verify the live site.
