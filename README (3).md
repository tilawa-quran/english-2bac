# English 2 Bac — تانية بكالوريا

## Handoff (book-v2 branch)

**Done on this branch**
- `data.js` rebuilt from the Gem 2027 Part One extraction: 5 units, 20 lessons, each lesson with its own word list and its own grammar. 1,109 words, 93 grammar topics, 378 explanation rows. English and Arabic verbatim from the extraction TSVs. The old 205 words are gone.
- `app.js` / `app.css`: unit → lesson list → lesson (words + grammar) → grammar topic (rows). Logo in the header.
- All 1,109 word clips (`w-<unit>-<lesson>-<index>.mp3`, 24 kHz mono 64 kbps) are on this branch.
- **Grammar audio complete: 100 clips** (`g-<unit>-<lesson>-<topic>.mp3`, 24 kHz mono 32 kbps). Seven topics were too long for one clip and are split into `-1`/`-2`; those topics carry `audio` + `audio2` in `data.js` and `app.js` plays the two parts back to back, in order. Topics split: 1.2 #9, 2.2 #0, 2.3 #2, 3.4 #0, 4.2 #0, 5.1 #1, 5.4 #0.
- App icon replaced with the new artwork (`logo.jpg` here, 256×256, also used for the header).
- `app.css` fix: one grammar row (1.2 #9, "Important Points") contains long slash-separated word lists with no spaces. That row was 772 px wide and, in RTL at phone width, the whole topic rendered blank. Long tokens now wrap (`overflow-wrap:anywhere`) and the page no longer overflows sideways.

**Builds (rebuilt 24 Dec from this branch's content)**
- 64 kbps word audio: **61,200,330 bytes (58.4 MB)**, md5 `fdb422d7f40a1c53c4acbaf194319022`.
- 32 kbps word audio: **44,890,058 bytes (42.8 MB)**, md5 `09e2f4f94e362e43a035f7a68a91b701`.
- Both: versionCode 6 / versionName 1.5, package `com.eng2bac.app`, minSdk 21 / target 34, 1,209 audio files stored uncompressed, signed v1 + v2.
- **Signing key changed.** The keystore that signed v1.4 was lost with the previous build machine, so these builds use a new key (cert SHA-256 `f8f6d0f5a196686ddf3085095b7e98e69a72ab74378793517ecb601562fd2f2b`). An installed v1.4 cannot be updated in place: uninstall once, then install v1.5.

**Blocker — the APK cannot be pushed from this machine**
- GitHub's web upload refuses any file over 25 MiB, and with the grammar audio both builds are well over it (58.4 MB / 42.8 MB). The `English2Bac.apk` on this branch is still the old 13.7 MB v1.4.
- `main` is untouched and still serves v1.4. Do not merge `book-v2` into `main` until a v1.5 APK is uploaded — otherwise the site's download button serves the old build.

**Next step that unblocks it:** push the APK with an authenticated git client or the release-asset API from a machine that has a token, then merge `book-v2` → `main` and verify the live site.

**Leftover**
- 220 old mp3 files from `main` are still in this branch (unused by the new data), plus 21 old `g-<unit>-<topic>.mp3` and some ` (2)` duplicates. They need deleting before the merge.
