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

- Keep local profile selection synchronous from device storage so the first screen never waits on a network request.
- Google Classroom uses custom per-user OAuth through the Google Identity Services token client (no Lovable connector exists for Classroom): the client ID is a publishable constant in `src/lib/classroom.ts`, tokens and fetched coursework are cached per profile on the device, and the Classroom panel is the only user-triggered online part besides the daily LGU timetable check. Never route Classroom calls through a backend.
