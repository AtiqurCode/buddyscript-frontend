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
- "Who liked" — posts show a stacked avatar preview (5 most recent, hover
  for a name) plus the total count, embedded in the feed. For comments and
  replies, click the like count to see the full list.
- Header, sidebars, stories row and mobile nav reproduce the full layout,
  including elements outside the required feature set (Google sign-in
  buttons, notifications panel, stories, chat icon). Those are visual only —
  wiring them up wasn't part of the brief.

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

- **Design reuse over re-styling.** The brief says "stick to the provided
  design", so the original Bootstrap + custom CSS and class names are reused
  directly rather than rebuilt in another framework. Tailwind (from the starter)
  was removed since nothing used it.
- **SPA mode.** Auth lives in the browser and the app talks to a separate API,
  so there is nothing to server-render; `ssr` is disabled.
- **`app/lib/api.ts` is the only place that "talks to the backend".** It's a
  thin `fetch` wrapper around the Laravel API (see `../Buddyscript-be`) —
  every function maps to one endpoint in its `routes/api.php`, attaches the
  Sanctum bearer token, and adapts the API's field names (`body`,
  `image_url`, `likes_count`, snake_case user fields, cursor-paginated
  `{data, meta}` envelopes) into the shapes the components use.
- **Comments are fetched on demand, not embedded in the feed**, and only once
  a post actually scrolls near the viewport (`lib/useInView.ts`, an
  `IntersectionObserver` hook) — a feed of dozens of posts doesn't fire one
  comments request per post the instant it mounts. The feed response does
  embed a 5-liker preview per post (`liked_by`) so the avatar stack renders
  without a follow-up request; the full liker list, and all of a comment's
  or reply's likers, are still fetched on demand from
  `GET /posts/{post}/likes` / `GET /comments/{comment}/likes`.
- **In-flight `GET` requests are de-duped** (`lib/api.ts`'s `inFlightGets`
  map, keyed by path) — two callers asking for the same resource at the same
  instant (React Strict Mode's double-invoked effects in dev, or two
  components independently wanting the same post) share one network request.
- **Posts paginate with "Load more"**, backed by the API's cursor (not
  page-number) pagination.
- **Visibility toggle is a checkbox, not a dropdown.** A `<select>` needed its
  own responsive rules to avoid overflowing the composer at narrow widths; a
  small inline checkbox sidesteps that entirely.
- **Every user gets a distinct avatar.** The API deterministically assigns
  one from a small pool of photos already bundled in the design assets
  (see the backend's `User::avatarUrl()`), rather than every account
  rendering the same placeholder image.

## Getting started

Point the app at a running instance of the Laravel API (`../Buddyscript-be`)
via `.env`:

```bash
cp .env.example .env   # VITE_API_URL, defaults to https://buddyscript-be.test/api
npm install
npm run dev        # http://localhost:5173
```

Seed accounts (from the backend's `DatabaseSeeder`): `test@example.com` /
`password`. You can also register a new account.

```bash
npm run typecheck  # react-router typegen && tsc
npm run build      # production build (build/client)
```
