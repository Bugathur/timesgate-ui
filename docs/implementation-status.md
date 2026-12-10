# Active implementation scope and evidence

The active goal includes the original TimesGate Controller / Hardware 402 requirements and the added Divoom Gallery / servoom requirements. This checklist does not reduce that scope. The previous MightY checkout is untouched. Work is in the Bugathur/timesgate-ui clone and feature branch.

Implemented and deployed so far:
- Original Node backend, plugin host, Canvas renderer and SDK retained; MIT licence and author preserved.
- Shared physical-IP transport lane, 1000 ms completion gap, timeouts, fail-closed pause, explicit resume, bounded queue, coalesced setters, transactional animation uploads and generation cancellation.
- Independent persistent plugin assignments; fixed legacy layouts and one-tile placement; clock/native replacement targets one slot.
- Native composition plugin/editor, JSON/bundle import/export, uploaded/static backgrounds, HTTP sources, shared upstream cache, DispData endpoints, partial-update command generation.
- LAN administration from any private network host, per owner's explicit instruction.
- Docker Compose/Traefik deployment, persistent configuration/plugins/uploads, health endpoint.
- Divoom Gallery with category/type/resolution/sort/search/pagination, optional account login, true decoded previews, original downloads, local library, naming/deletion, provenance/deduplication and native/SDK reuse.
- Unmodified servoom decoders inside the existing container; Apache licence included as a dependency, no separate service.
- Original ClockImagePixelId graphical import and previews, including a dedicated assigned-resources option in Clock faces.
- Standard media-state plugin for selecting imported idle/active/error animations.

Evidence:
- Owner confirmed static image, two-frame autonomous animation, original ClockId 182 and multiple plugins on different screens with unaffected neighbours.
- Brightness write/readback and restoration were verified through the new queue.
- Browser showed deployed Gallery, loaded real preview images and native/source/media-state controls without console errors.
- Four ClockImagePixelId binaries decoded: 17 / 64×64 / one frame, including baked clock/weather elements.
- Several actual static/animated 128×128 resources: format 26; layered sources: format 39.
- Mock/local tests cover transport, assignment persistence, source sharing, exact uploaded-GIF bytes/timing, deduplication, unsupported retention and SDK/state selection without real hardware.

Additional verification:
- Latest deployment and grouped header navigation verified in the browser; restart persistence verified by SHA-256 for the library index and all 20 stored originals (2026-12-10).
- Formats 31 and 40 passed synthetic 128×128 two-frame adapter tests, including layer retention for 40. Actual cloud samples for these formats remain unverified. Broken/truncated 31 imports are rejected instead of accepting upstream blank-frame fallback.

Still to complete or substantiate:
- Authenticated store discovery: login UI exists, but no account credentials have been supplied; no claim that full editable clock layouts are impossible.
- New Gallery GIF playback and native-background/multi-metric physical acceptance remain unverified. The owner previously prohibited repetitive hardware tests and visual-confirmation rounds. Do not silently resume those earlier tests; the new Gallery request includes new device scenarios, which need careful handling without returning to repeated basic tests.
- Native periodic value polling and TextId partial-update visibility are not proven by a ReturnCode 0 alone.
- Full completion requires checking the original numbered requirements, not only this summary. Do not mark the goal complete based on this checklist alone.

Render/send cadence regression test verifies coalescing, latest-state sending, unchanged suppression and cancellation after ownership removal, entirely on a mock transport.

Native composition adapter checks now cover NewFlag 0 for one changed TextId, no resend for unchanged documents, full replacement on element removal, cancellation, independence from another screen assignment, and portable local GIF export/import with base-URL rewriting. These are command-generation/storage checks, not physical display evidence. Independent HTTP polling of two fields shares one external request.

Deployed HTTP checks (without apply): saving a native composition, reading it back and exporting its actual animated library background succeeded through Traefik. The temporary composition was removed afterward. Plugin checkbox application now replaces that plugin’s own screen selection, retaining other owners; regression coverage includes clearing all selected slots and rejecting invalid selections before mutation.

The requirement/evidence matrix, including all remaining physical and authenticated-store gaps, is maintained in [acceptance.md](acceptance.md).

Live anonymous browser checks verified two 12-record pages without overlap for both space search and Nature category. Resource metadata disclosures, saved plugin-panel restoration and direct #plugins navigation were checked without console errors or hardware commands.

Real runtime SDK acceptance used a temporary ZIP-installed plugin through the original manager. Imported media frames and Canvas produced a valid 128×128 PNG. Source polling continued with all test app tabs closed; installed code/settings/source and rendering survived container restart. Cleanup removed the temporary plugin/source/settings and confirmed no automatic assignments. All four decoded ClockImagePixelId PNGs were visually inspected and classified individually in catalog-research.md.
