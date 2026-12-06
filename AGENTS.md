<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.
<!-- LOVABLE:END -->

- Notification relay credentials are AES-GCM encrypted in owner-scoped Cloud rows and accessed only through authenticated server functions; never store API keys in local app state or exports.
- Relay uses POST JSON with per-recipient operation metadata and a configurable Authorization Bearer or X-API-Key header; acceptance by the relay is not proof of recipient delivery.
- Accounting state and mutation outbox commit together in IndexedDB; retain legacy localStorage as a recovery mirror and migrate without clearing it, because existing users must not lose saved records.
- Apply queued record-ID patches under a database row lock with a scope/operation-ID ledger; overlay remaining local patches on cloud reads, because retries and concurrent devices must not duplicate or overwrite unsent records.
- The generated Workbox worker registers only through the guarded PWA wrapper on published origins; it precaches every screen in src/lib/offline-pages.ts as a build-revisioned `?app-shell=1` shell plus public/offline.html, and navigations go network-first (4s) then fall back to that precached shell, because a runtime-cached page can be missing or reference deleted assets and previews must never be trapped behind an app-shell cache.
- Statement print previews open in-app (PrintPreviewHost, #print-preview history entry) and phone PDFs go to share/download, never window.open, because new windows in the installed app leave the system and break Android back.
- PDFs render with html2canvas-pro (not html2canvas), because html2canvas 1.4 drew Arabic text low enough to be clipped by table borders.
- PDF documents embed only bundled font-face CSS, not the app theme stylesheet, because html2canvas cannot parse the theme's OKLCH colors and PDFs must render offline.
- Bind queued accounting and relay events to their original account/workspace; never automatically send another account's local data after identity changes, because local persistence outlives sign-in sessions.
