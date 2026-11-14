# Roadmap

- [x] Simplify the side panel to one-tap profile switching
- [x] Keep only one Add profile action in the profile list
- [x] Remove profile details, WhatsApp, and offline footer items
- [x] Improve phone spacing, safe areas, and first-screen rendering
- [x] Verify the updated phone experience and build
- [x] Google Classroom: fix invalid scope (student.readonly → courses.readonly), prompt "consent select_account", token cache v3
- [x] Classroom panel: Work / Materials tabs, Turn In + Unsubmit, materials viewer — code verified in preview (connect popup, correct scopes)
- [x] Add a Student Portal shortcut that opens LGU's official portal in a new tab
- [x] In-app Student Portal viewer with browser fallback
- [x] Verify the shortcut reaches LGU's official login page; autofill remains the browser's responsibility
- [ ] Fix the in-app portal opening on the official login page and diagnose the dashboard load error
- [ ] Link Student Portal sign-in assistance to each local timetable profile; honor browser cross-site autofill/security limits

## Open

- [ ] Momin: finish Google Cloud setup — enable Classroom API, add test users to the OAuth consent screen, keep Authorized JavaScript origins current (lgu.lovable.app, id-preview URL, localhost:8080). Blocked on Momin.
- [ ] Verify a real end-to-end Classroom connect (account chosen, classes listed, Turn In) — blocked on Momin's Google test account.
- [ ] Admin analytics dashboard (/admin for Momin: total users, device types) — planned, not started.
- [ ] File attachments on Turn In (needs a Drive scope added later) — deferred.
