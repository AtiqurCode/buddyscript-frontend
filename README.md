# Buddy Script — Frontend

A React frontend for the Buddy Script social feed, built from the provided
Login, Register and Feed designs. This is the frontend deliverable; the
backend is a separate Laravel API.

## Stack

React 19 on React Router v8, running in framework mode as a plain SPA.
Bootstrap 5 plus the provided custom stylesheets (`common`, `main`,
`responsive`) — the original design is reused verbatim rather than
re-implemented, so the pages match the supplied HTML/CSS exactly. Written
in TypeScript throughout.

## What's implemented

**Authentication**
- Register (first name, last name, email, password) and log in.
- Session persisted client-side as a token in `localStorage`, or
  `sessionStorage` when "Remember me" is off.
- `/feed` is a protected route; anyone not logged in gets redirected to
  `/login`.

**Feed**
- Create a post with text and/or an image, marked Public or Private. Posts
  render newest-first, and private ones are only visible to whoever wrote
  them.
- Like and unlike posts, comments and replies, with the state always
  reflecting what's actually true on the server.
- Comments and threaded replies.
- Click a like count to see who liked it. Posts show a stacked avatar
  preview (5 most recent likers, hover for a name) plus the total count
  right in the feed; comments and replies open the full list on click.
- Each post shows its single latest comment for free — "view previous
  comments" loads older ones a page at a time, and a comment's replies only
  load once you expand that comment.
- Header, sidebars, stories row and mobile nav reproduce the full layout,
  including things outside the required feature set like the Google
  sign-in buttons, notifications panel, and chat icon. Those are visual
  only; wiring them up wasn't part of the brief.

## Project structure

```
app/
  lib/
    api.ts      # HTTP client for the Laravel API (the only module that fetches)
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

The brief said to stick to the provided design, so the original Bootstrap
and custom CSS class names are reused directly instead of rebuilt in
another framework. Tailwind, which came with the starter template, was
removed since nothing actually used it. The app also runs in plain SPA
mode — auth lives in the browser and everything talks to a separate API, so
there's nothing to server-render, and `ssr` is disabled.

`app/lib/api.ts` is the only place in the app that talks to the backend.
It's a thin fetch wrapper: every function maps to one endpoint in the
Laravel app's `routes/api.php`, attaches the Sanctum bearer token, and
converts the API's field names (`body`, `image_url`, `likes_count`,
snake_case user fields, cursor-paginated `{data, meta}` envelopes) into the
shapes the rest of the app uses.

A post's feed entry is mostly self-contained — it comes with a 5-liker
avatar preview and its single latest top-level comment already attached, so
a card has something to show immediately with nothing to wait on. Past
that, everything else loads on request instead of up front: "view previous
comments" pages through the comments endpoint, expanding a comment loads its
replies, and a full liker list only loads when someone actually clicks a
like count. A feed of dozens of posts never ends up firing a request for
content nobody asked to see.

In-flight GET requests to the same path are also de-duplicated
(`inFlightGets` in `api.ts`), so if two things ask for the same resource at
the same moment — which happens constantly in dev because of React Strict
Mode double-invoking effects — they share one network call instead of
firing two.

Posts paginate with a "Load more" button, backed by the API's cursor
pagination rather than page numbers. And the visibility toggle on the
composer is a plain checkbox instead of a dropdown, mostly because a
`<select>` needed its own responsive rules to avoid overflowing the
composer at narrow widths, and a small inline checkbox sidesteps that
entirely.

Every user gets a visually distinct avatar. The API deterministically
assigns each one from a small pool of photos already bundled in the design
assets (see the backend's `User::avatarUrl()`), so accounts don't all show
the same placeholder picture anymore.

## Getting started

Point the app at a running instance of the Laravel API (`../Buddyscript-be`)
via `.env`:

```bash
cp .env.example .env   # VITE_API_URL, defaults to https://buddyscript-be.test/api
npm install
npm run dev        # http://localhost:5173
```

Seed accounts come from the backend's `DatabaseSeeder`: `test@example.com` /
`password`. You can also just register a new account.

```bash
npm run typecheck  # react-router typegen && tsc
npm run build      # production build (build/client)
```

## Deployment

Live at `https://buddyscripts.netlify.app`, deployed on Netlify. `netlify.toml`
runs `npm run build` and publishes `build/client`, with every route rewritten
to `/index.html` since this is a client-side-routed SPA. `VITE_API_URL` is
set in Netlify's site environment variables and points at the live API —
Vite inlines it at build time, so changing it needs a new deploy, not just
a restart.
