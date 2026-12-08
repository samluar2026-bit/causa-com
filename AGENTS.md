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

- Account-free chat uses expiring, hashed visitor cookies verified server-side; privileged queries always filter by the verified visitor ID to keep conversations private without anonymous Auth users.
- Visitor cookies use Secure, SameSite=None and Partitioned on HTTPS, and Lax on local HTTP, so embedded previews retain private sessions without requiring sign-in.
- Public chat routes fetch private visitor history after hydration; no visitor-dependent reads or writes run during prerender.
- Groq uses Chat Completions and returns its stream directly, avoiding the Lovable gateway run-ID wait on external requests.
- Bound model context by complete user turns, preserve the latest request without truncation, and classify provider failures without exposing raw error bodies; stored chat history stays intact.
- Load the Mermaid plugin only for diagram responses after hydration, catching import failures so an optional diagram dependency cannot blank the chat; keep source-code fallback available.
- Account-free RPC uses visitor cookies, not the Supabase auth attacher, to avoid waiting on a nonexistent sign-in session.
- Keep translation direction and contextual travel activation in the browser-safe chat-helpers module; the server applies their instructions without changing existing media tools.
- Web projects require persisted consent before file writes; an explicit visitor creation request authorizes a private project, while plan-only requests wait for approval. Publication remains a separate action with an isolated static snapshot and network-restricted opaque sandbox.
- Per-project secrets are AES-GCM encrypted server-side and returned only as names; environment downloads contain empty assignments, never stored values, and file writes/publication reject stored secret values to prevent disclosure.
