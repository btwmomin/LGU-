# Roadmap

- [x] Simplify the side panel to one-tap profile switching
- [x] Keep only one Add profile action in the profile list
- [x] Remove profile details, WhatsApp, and offline footer items
- [x] Improve phone spacing, safe areas, and first-screen rendering
- [x] Verify the updated phone experience and build
- [x] Google Classroom: fix invalid scope (student.readonly → courses.readonly), prompt "consent select_account", token cache v3
- [x] Classroom panel: Work / Materials tabs, Turn In + Unsubmit, materials viewer — code verified in preview (connect popup, correct scopes)
- [x] Student Portal shortcut opens LGU through Capacitor Browser on Android and a new tab on web; Attendance Tracker remains separate
- [x] Add a Student Portal shortcut that opens LGU's official portal in a new tab
- [x] In-app Student Portal viewer starts at LGU's official sign-in page (dashboard redirects there when signed out)
- [ ] Per-profile portal autofill — blocked because the portal form is cross-origin inside the app; do not store passwords or claim autofill works

## Open

- [ ] Momin: finish Google Cloud setup — enable Classroom API, add test users to the OAuth consent screen, keep Authorized JavaScript origins current (lgu.lovable.app, id-preview URL, localhost:8080). Blocked on Momin.
- [ ] Momin: verify LGU sign-in and reCAPTCHA inside a freshly rebuilt APK on an Android phone — native portal session behavior is not verified here
- [ ] Verify a real end-to-end Classroom connect (account chosen, classes listed, Turn In) — blocked on Momin's Google test account.
- [ ] Admin analytics dashboard (/admin for Momin: total users, device types) — planned, not started.
- [ ] File attachments on Turn In (needs a Drive scope added later) — deferred.
- [x] Native Student Portal hub (attendance + bunk calculator, marks, fee) saved per profile
- [ ] Automatic sync from LGU portal — blocked: portal login requires password + Google reCAPTCHA
