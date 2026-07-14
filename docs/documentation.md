# Buddy Script — what I built and why

This is my submission for the Appifylab Full Stack Engineer task: a social
feed app built from the provided Login, Register and Feed designs. It's two
repos (a React frontend and a Laravel API) but one product, so I'm covering
both in one doc rather than writing two separate write-ups. I'll say
"frontend" or "backend" only where it actually matters which side something
lives on.

- Frontend repo: https://github.com/AtiqurCode/buddyscript-frontend
- Backend repo: https://github.com/AtiqurCode/buddyscript-backend
- Live app: https://buddyscripts.netlify.app
- Live API: https://buddyscript-be.mdatiqur.me

## What's there

You can register with a first name, last name, email and password, then log
in. Sessions are a token stored in `localStorage` or `sessionStorage`
depending on whether "Remember me" was checked at login.

Once logged in you land on a protected feed, newest posts first. You can
write a post with text and/or an image and mark it Public or Private —
private posts are only ever visible to whoever wrote them, and that's
enforced by the database query itself, not filtered out after the fact.
Everything's like-able: posts, comments, replies (one level deep), all with
correct like/unlike state. Click a like count and you'll see who liked it —
posts show a small stack of the 5 most recent likers' avatars right in the
feed, and clicking through on a comment or reply opens the full list.

The original HTML/CSS design is used as-is — Bootstrap 5 plus the supplied
stylesheets, nothing rebuilt in Tailwind or anything else. The brief said to
stick to the provided design, so the class names and layout are untouched;
only the login/register/feed functionality itself got wired up.

## How it's put together

The frontend is React 19 on React Router v8, running as a plain SPA — no
server rendering, since once auth and data both live in the browser talking
to an external API there's nothing left to render server-side. `app/lib/api.ts`
is the only file that talks to the backend; every component goes through it.

The backend is Laravel 13 on PHP 8.4, MySQL in production, a pure JSON API
with no Blade views. Auth is Sanctum bearer tokens rather than
cookie/session auth, mostly because the frontend and backend live on
different hosts and token auth doesn't care about same-site cookies.

The two talk over plain fetch and JSON, with the token attached as an
`Authorization: Bearer` header.

## Decisions worth explaining

Comments and replies live in one table, not two. A `comments` row with
`parent_id` set to null is a top-level comment; with it set, it's a reply.
They're identical in every other way — same author, body, likes — so a
separate `replies` table would just be duplicating the model, the policy and
the like logic for nothing. `post_id` is copied onto every row including
replies, so a whole thread loads in one query instead of walking `parent_id`
back up the table.

Likes work the same way: one polymorphic table (`likeable_type` /
`likeable_id`) shared by posts, comments and replies instead of three
separate like systems. The unique index on `(likeable_type, likeable_id,
user_id)` does double duty — it stops someone liking the same thing twice
and it's also the index every "does this user like this" / "how many likes"
query hits.

Pagination is cursor-based everywhere, not page numbers, on posts and on
comments. Offset pagination gets slower the deeper you page into a big
table; cursor pagination just doesn't, and that's the difference that
actually matters once there's a lot of content instead of a dozen rows.

Who-liked isn't handled the same way everywhere, and that's deliberate. A
post embeds a 5-liker preview directly in the feed response so the avatar
stack shows up with no extra request. Comments and replies fetch their full
liker list on demand instead, the first time someone actually clicks the
count — sending every liker's name with every comment on every page load
would be wasted work almost all the time, since most people never click it.

Every user gets a different-looking avatar. There's no avatar upload feature
in scope, so rather than have every account render the same placeholder
image, the backend just deterministically picks one of a handful of
headshot photos already bundled in the design assets, based on the user's
id. No new dependency, no call out to some third-party avatar service.

A post's feed entry only ever carries its single latest comment, not the
whole thread — older comments and a comment's replies both load separately,
only once someone actually asks to see them. Same idea as the liker preview:
loading full threads for every post on every feed page would mean paying for
conversations nobody's going to read on that particular visit. On the
frontend side, in-flight GET requests to the same path are also
de-duplicated, so if two things ask for the same resource at the same
moment — which happens a lot in dev thanks to React Strict Mode
double-invoking effects — they share one network request instead of firing
two.

Counts and like state (likes_count, comments_count, liked_by_me) are all
computed inside the query with `withCount`/`withExists`, never per-row in a
loop. Doing it per-row would mean an extra query for every post on every
page, which is fine at ten posts and not fine at scale.

There's no edit or delete on posts or comments. It wasn't in the required
feature set, so there's no endpoint, no UI, and no unused policy method left
lying around for either.

Every authenticated route is rate-limited, not just login and register — a
logged-in client shouldn't be able to hammer create-post, comment or like
endpoints with no cap at all. It's keyed per user rather than per IP, since
auth resolves the user before the throttle check even runs.

Login sessions expire after 30 days on their own, with no extra code
required — Sanctum already checks a token's age on every request and just
stops accepting it once it's too old, so a copied or leaked token isn't
valid forever. 30 days specifically because the login page has a "Remember
me" checkbox, and logging people out constantly would make that checkbox
meaningless.

## Things I'd improve with more time

Nothing here is actually broken, but if I kept working on this, the "who
liked this post" preview is what I'd fix next. To show the 5 most recent
likers, the backend currently pulls *all* of a post's likes out of the
database first and then just keeps the first 5. For a normal post with a
handful of likes that's instant and nobody would ever notice. But if one
post ever got a few thousand likes, that query would be doing a lot more
work than it needs to, and it'd be worth rewriting to only ever fetch the 5
rows it actually needs.
