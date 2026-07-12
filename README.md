# Buddy Script — Frontend

A React frontend for the Buddy Script social feed, built from the provided
Login, Register and Feed designs. This is the **frontend** deliverable; the
backend is a separate Laravel API.

## Stack

- **React 19** + **React Router v8** (framework mode, running as an SPA)
- **Bootstrap 5** + the provided custom stylesheets (`common`, `main`,
  `responsive`) — the original design is reused verbatim, not re-implemented, so
  the pages match the supplied HTML/CSS.
- **TypeScript**

## What's implemented

**Authentication**
- Register (first name, last name, email, password) and login.
- Session persisted client-side via a token in `localStorage`
  (`sessionStorage` when "Remember me" is off).
- `/feed` is a protected route — unauthenticated visitors are redirected to
  `/login`.

**Feed**
- Create a post with text and/or an image, marked **Public** or **Private**.
- Posts render newest-first. Private posts are visible only to their author.
- Like / unlike posts, comments and replies, with correct like state.
- Comments and threaded replies.
- "Who liked" — click a like count to see the list of people.
- Header, sidebars, stories row and mobile nav reproduce the full layout,
  including elements outside the required feature set (Google sign-in
  buttons, notifications panel, stories, chat icon). Those are visual only —
  wiring them up wasn't part of the brief.

## Project structure

```
app/
  lib/
    api.ts      # In-memory mock of the backend API (the single seam to swap)
    auth.tsx    # Auth context, session persistence, <RequireAuth>
    types.ts    # Shared domain types
    time.ts     # "x minutes ago" helper
  components/
    AuthLayout.tsx
    feed/       # Header, MobileHeader, MobileBottomNav, LeftSidebar,
                # RightSidebar, StoriesBar, CreatePost, PostCard,
                # CommentInput, SwitchingButton
  routes/       # home (redirect), login, register, feed
public/assets/  # Provided CSS, images and fonts
```

## Key decisions

- **Design reuse over re-styling.** The brief says "stick to the provided
  design", so the original Bootstrap + custom CSS and class names are reused
  directly rather than rebuilt in another framework. Tailwind (from the starter)
  was removed since nothing used it.
- **SPA mode.** Auth lives in the browser and the app talks to a separate API,
  so there is nothing to server-render; `ssr` is disabled.
- **`app/lib/api.ts` is the only place that "talks to the backend".** Right now
  it holds seeded data in memory and returns Promises with the same shapes the
  Laravel endpoints will return. Wiring the real API later means replacing those
  function bodies with HTTP calls — components don't change.
- **Visibility toggle is a checkbox, not a dropdown.** A `<select>` needed its
  own responsive rules to avoid overflowing the composer at narrow widths; a
  small inline checkbox sidesteps that entirely.

### Notes for the backend (Laravel)

- Passwords must be hashed server-side (the mock keeps them in memory only).
- For "millions of posts and reads", the feed should be paginated
  (cursor/keyset on `created_at`), like counts denormalised, and visibility
  filtering pushed into the query. `listPosts` is written to map cleanly onto a
  paginated endpoint.

## Getting started

```bash
npm install
npm run dev        # http://localhost:5173
```

Seed accounts for the mock API: `karim@example.com` / `password` and
`radovan@example.com` / `password`. You can also register a new account.

```bash
npm run typecheck  # react-router typegen && tsc
npm run build      # production build (build/client)
```
