import type {
  AuthResult,
  Comment,
  Credentials,
  Post,
  PublicUser,
  RegisterInput,
  Reply,
  User,
  Visibility,
} from "./types";

/**
 * Thin fetch wrapper around the Laravel API. Every function here mirrors one
 * endpoint in routes/api.php; components only ever talk to this module, so
 * the HTTP/JSON details (headers, wrapping, field names) stay out of the UI.
 */

// Vite inlines this at build time — set VITE_API_URL (or API_URL) in Netlify
// Site settings → Environment variables, then trigger a new deploy.
const API_BASE = (import.meta.env.VITE_API_URL || "https://buddyscript-be.test/api").replace(
  /\/$/,
  "",
);

export class ApiError extends Error {
  status: number;
  errors?: Record<string, string[]>;

  constructor(message: string, status: number, errors?: Record<string, string[]>) {
    super(message);
    this.status = status;
    this.errors = errors;
  }
}

let authToken: string | null = null;

/** Kept in sync with the persisted token by AuthProvider (see lib/auth.tsx). */
export function setAuthToken(token: string | null) {
  authToken = token;
}

// GET requests currently in flight, keyed by path. Two callers asking for the
// same resource at the same instant (React Strict Mode's double-invoked
// effects in dev, or two components independently wanting the same post)
// share one network request instead of issuing a duplicate.
const inFlightGets = new Map<string, Promise<unknown>>();

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const method = (options.method ?? "GET").toUpperCase();
  if (method === "GET") {
    const existing = inFlightGets.get(path);
    if (existing) return existing as Promise<T>;
    const promise = performRequest<T>(path, options).finally(() => inFlightGets.delete(path));
    inFlightGets.set(path, promise);
    return promise;
  }
  return performRequest<T>(path, options);
}

async function performRequest<T>(path: string, options: RequestInit): Promise<T> {
  const headers = new Headers(options.headers);
  headers.set("Accept", "application/json");
  if (options.body !== undefined && !(options.body instanceof FormData)) {
    headers.set("Content-Type", "application/json");
  }
  if (authToken) headers.set("Authorization", `Bearer ${authToken}`);

  const res = await fetch(`${API_BASE}${path}`, { ...options, headers });

  if (res.status === 204) return undefined as T;

  const data = await res.json().catch(() => null);

  if (!res.ok) {
    throw new ApiError(data?.message ?? "Something went wrong.", res.status, data?.errors);
  }

  return data as T;
}

// --- API -> frontend shape adapters ------------------------------------------

interface ApiUser {
  id: number;
  first_name: string;
  last_name: string;
  name: string;
  email: string;
  avatar: string;
}

interface ApiReply {
  id: number;
  author: ApiUser;
  body: string;
  created_at: string;
  likes_count: number;
  liked_by_me: boolean;
}

interface ApiComment extends ApiReply {
  replies_count: number;
}

interface ApiPost {
  id: number;
  author: ApiUser;
  body: string | null;
  image_url: string | null;
  visibility: Visibility;
  created_at: string;
  likes_count: number;
  comments_count: number;
  liked_by_me: boolean;
  liked_by: ApiUser[];
  latest_comment: ApiComment | null;
}

/** Convert our own `User` (already resolved from the API) into a `PublicUser`. */
export function toPublicUser(user: User): PublicUser {
  return { id: user.id, name: `${user.firstName} ${user.lastName}`.trim(), avatar: user.avatar };
}

function mapPublicUser(user: ApiUser): PublicUser {
  return { id: user.id, name: user.name, avatar: user.avatar };
}

function mapUser(user: ApiUser): User {
  return {
    id: user.id,
    firstName: user.first_name,
    lastName: user.last_name,
    email: user.email,
    avatar: user.avatar,
  };
}

function mapReply(reply: ApiReply): Reply {
  return {
    id: reply.id,
    author: mapPublicUser(reply.author),
    text: reply.body,
    createdAt: Date.parse(reply.created_at),
    likesCount: reply.likes_count,
    likedByMe: reply.liked_by_me,
  };
}

function mapComment(comment: ApiComment): Comment {
  return {
    ...mapReply(comment),
    replyCount: comment.replies_count,
  };
}

function mapPost(post: ApiPost): Post {
  return {
    id: post.id,
    author: mapPublicUser(post.author),
    text: post.body ?? "",
    image: post.image_url ?? undefined,
    visibility: post.visibility,
    createdAt: Date.parse(post.created_at),
    likesCount: post.likes_count,
    commentsCount: post.comments_count,
    likedByMe: post.liked_by_me,
    likedBy: (post.liked_by ?? []).map(mapPublicUser),
    latestComment: post.latest_comment ? mapComment(post.latest_comment) : null,
  };
}

// --- Auth ----------------------------------------------------------------

export async function register(input: RegisterInput): Promise<AuthResult> {
  const data = await request<{ user: ApiUser; token: string }>("/register", {
    method: "POST",
    body: JSON.stringify({
      first_name: input.firstName,
      last_name: input.lastName,
      email: input.email,
      password: input.password,
    }),
  });
  return { user: mapUser(data.user), token: data.token };
}

export async function login(creds: Credentials): Promise<AuthResult> {
  const data = await request<{ user: ApiUser; token: string }>("/login", {
    method: "POST",
    body: JSON.stringify(creds),
  });
  return { user: mapUser(data.user), token: data.token };
}

export async function logout(): Promise<void> {
  await request<void>("/logout", { method: "POST" });
}

/** Restore a session from a stored token (called on page load). */
export async function userFromToken(token: string): Promise<User | null> {
  setAuthToken(token);
  try {
    const data = await request<{ user: ApiUser }>("/user");
    return mapUser(data.user);
  } catch {
    setAuthToken(null);
    return null;
  }
}

// --- Feed ------------------------------------------------------------------

export interface PostPage {
  posts: Post[];
  nextCursor: string | null;
}

/** Newest-first feed page. Pass the previous page's `nextCursor` to page forward. */
export async function listPosts(cursor?: string | null): Promise<PostPage> {
  const qs = cursor ? `?cursor=${encodeURIComponent(cursor)}` : "";
  const data = await request<{ data: ApiPost[]; meta: { next_cursor: string | null } }>(
    `/posts${qs}`,
  );
  return { posts: data.data.map(mapPost), nextCursor: data.meta.next_cursor };
}

export async function createPost(input: {
  text: string;
  image: File | null;
  visibility: Visibility;
}): Promise<Post> {
  const form = new FormData();
  if (input.text.trim()) form.append("body", input.text.trim());
  if (input.image) form.append("image", input.image);
  form.append("visibility", input.visibility);

  const data = await request<ApiPost>("/posts", { method: "POST", body: form });
  return mapPost(data);
}

export async function togglePostLike(
  postId: number,
): Promise<{ liked: boolean; likesCount: number }> {
  const data = await request<{ liked: boolean; likes_count: number }>(`/posts/${postId}/like`, {
    method: "POST",
  });
  return { liked: data.liked, likesCount: data.likes_count };
}

// --- Comments & replies ------------------------------------------------------

export interface CommentPage {
  /** Newest first, same order the API returns — one cursor page at a time. */
  comments: Comment[];
  nextCursor: string | null;
}

/**
 * A page of top-level comments, newest first. The very latest one is
 * already embedded in the post from `listPosts` — this is only for
 * "view previous comments" and further pages beyond it.
 */
export async function listComments(postId: number, cursor?: string | null): Promise<CommentPage> {
  const qs = cursor ? `?cursor=${encodeURIComponent(cursor)}` : "";
  const data = await request<{ data: ApiComment[]; meta: { next_cursor: string | null } }>(
    `/posts/${postId}/comments${qs}`,
  );
  return { comments: data.data.map(mapComment), nextCursor: data.meta.next_cursor };
}

export async function addComment(postId: number, text: string): Promise<Comment> {
  const data = await request<ApiComment>(`/posts/${postId}/comments`, {
    method: "POST",
    body: JSON.stringify({ body: text.trim() }),
  });
  return mapComment(data);
}

export interface ReplyPage {
  /** Oldest first, same order the API returns. */
  replies: Reply[];
  nextCursor: string | null;
}

/** A comment's replies, loaded only once the user expands them. */
export async function listReplies(commentId: number, cursor?: string | null): Promise<ReplyPage> {
  const qs = cursor ? `?cursor=${encodeURIComponent(cursor)}` : "";
  const data = await request<{ data: ApiReply[]; meta: { next_cursor: string | null } }>(
    `/comments/${commentId}/replies${qs}`,
  );
  return { replies: data.data.map(mapReply), nextCursor: data.meta.next_cursor };
}

export async function addReply(commentId: number, text: string): Promise<Reply> {
  const data = await request<ApiReply>(`/comments/${commentId}/replies`, {
    method: "POST",
    body: JSON.stringify({ body: text.trim() }),
  });
  return mapReply(data);
}

/** Same endpoint for a comment or a reply — both are rows in the comments table. */
export async function toggleCommentLike(
  commentId: number,
): Promise<{ liked: boolean; likesCount: number }> {
  const data = await request<{ liked: boolean; likes_count: number }>(
    `/comments/${commentId}/like`,
    { method: "POST" },
  );
  return { liked: data.liked, likesCount: data.likes_count };
}

export async function listCommentLikers(commentId: number): Promise<PublicUser[]> {
  const data = await request<{ data: ApiUser[] }>(`/comments/${commentId}/likes`);
  return data.data.map(mapPublicUser);
}
