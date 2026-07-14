# Buddy Script — what I built and why

This is my submission for the Appifylab Full Stack Engineer task: a social
feed app built from the provided Login, Register and Feed designs. It's two
repos — a React frontend and a Laravel API — but one product, so this doc
covers both together and just says "frontend" or "backend" where it matters
which side something is on.

- Frontend repo: https://github.com/AtiqurCode/buddyscript-frontend
- Backend repo: https://github.com/AtiqurCode/buddyscript-backend
- Live app: https://buddyscripts.netlify.app
- Live API: https://buddyscript-be.mdatiqur.me

## What's there

- Register (first name, last name, email, password) and login. Sessions are
  a Sanctum token kept in `localStorage` or `sessionStorage` depending on
  whether "Remember me" is checked.
- A protected feed, newest posts first. Anyone can post text and/or an
  image, mark it Public or Private. Private posts are only ever visible to
  the person who wrote them — that's enforced in the database query, not
  filtered out afterwards.
- Like/unlike on posts, comments and replies, with the like state and count
  always correct.
- Comments and threaded replies (one level deep).
- "Who liked" — a post shows a small stack of the 5 most recent likers'
  avatars plus the total count, right in the feed. For a comment or reply,
  clicking the like count opens the full list.
- The original HTML/CSS design is reused as-is (Bootstrap 5 + the supplied
  stylesheets), not rebuilt in Tailwind or anything else — the brief said
  to stick to the provided design, so the class names and layout are
  untouched, only the parts wired up are the login/register/feed
  functionality.

## How it's put together

**Frontend** is React 19 on React Router v8, running in plain SPA mode (no
server rendering — there's nothing to render server-side once auth and data
both live in the browser talking to an external API). `app/lib/api.ts` is
the only file that talks to the backend; every component goes through it.

**Backend** is Laravel 13 + PHP 8.4, MySQL, a pure JSON API with no
Blade views. Auth is Sanctum bearer tokens rather than cookie/session auth,
since the frontend and backend can end up on different hosts and token auth
doesn't need same-site cookies to work.

They talk over plain fetch + JSON, with the token attached as an
`Authorization: Bearer` header.

## Decisions worth explaining

**Comments and replies are one table, not two.** A `comments` row with
`parent_id` null is a top-level comment; with `parent_id` set, it's a
reply. They're identical in every other way — same author, body, likes —
so a separate `replies` table would just duplicate the model, the policy,
and the like logic for nothing. `post_id` is copied onto every row,
including replies, so a whole comment thread loads in one query instead of
walking `parent_id` back up the table.

**Likes are one polymorphic table**, reused across posts, comments and
replies (`likeable_type` / `likeable_id`) instead of three separate like
systems. The unique index on `(likeable_type, likeable_id, user_id)` both
stops a double-like and doubles as the lookup index for every "does this
user like this" / "how many likes" query.

**Cursor pagination everywhere, not page numbers** — on posts and on
comments. Offset pagination gets slower the deeper you page into a big
table; cursor pagination doesn't, which is the difference that actually
matters once there are a lot of posts instead of a dozen.

**Who-liked isn't the same everywhere on purpose.** A post embeds a
5-liker preview directly in the feed response, so the avatar stack renders
with no extra request. Comments and replies fetch their full liker list on
demand, the first time someone clicks the count, since sending every
liker's name with every comment on every page load would be wasted work
almost all of the time.

**Every user gets a different-looking avatar.** There's no avatar-upload
feature in scope, so instead of every account rendering the same
placeholder image, the backend deterministically picks one of a handful of
headshot photos already bundled in the design assets, keyed off the user's
id. No new dependency, no network call to a third-party avatar service.

**Comments aren't fetched until a post is actually about to be seen.** Each
post card only asks for its comments once it scrolls near the viewport
(an `IntersectionObserver` hook on the frontend), not the instant the feed
mounts — a feed of dozens of posts shouldn't fire dozens of comment
requests before the user has scrolled past the second one. In-flight `GET`
requests are also de-duplicated by path, so two things asking for the same
resource at the same moment (React's Strict Mode double-invoking effects in
dev is the common case) share one request instead of firing two.

**Counts and like-state are computed in the query**, with `withCount` /
`withExists`, not per row in a loop — the alternative is one extra query
per post per page, which stops being fine long before "millions of posts."

**No edit or delete on posts/comments.** Not in the required feature set,
so there's no endpoint, no UI, and no unused policy method sitting around
for either.

**Rate limiting on every authenticated route**, not just login/register —
a logged-in client can't hammer create-post/comment/like endpoints with no
cap. Keyed per user (auth resolves first), not per IP, so people behind the
same NAT don't share one bucket.

**Login sessions expire after 30 days**, on their own, with no extra code —
Sanctum checks a token's age on every request and just stops accepting it
past that point, so a copied or leaked token isn't valid forever. 30 days
was picked to match the "Remember me" checkbox on login: long enough that
checking it actually means something, short enough that it isn't forever.

## Things I'd improve with more time

Nothing here is broken — the app works correctly — but if I kept working on
this, this is the one thing I'd tackle next:

- **The "who liked this post" preview isn't as efficient as it could be.**
  To show the 5 most recent likers on a post, the backend currently pulls
  *all* of that post's likes from the database first and then just keeps
  the first 5. For a normal post with a handful of likes, that's instant
  and no one would notice. But if one post ever got thousands of likes,
  this specific part would start doing more work than it needs to, and
  would be worth rewriting to fetch only the 5 it actually needs.
