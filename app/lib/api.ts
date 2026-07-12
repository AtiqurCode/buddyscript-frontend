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
 * In-memory stand-in for the backend API.
 *
 * Every function here mirrors an endpoint the Laravel API will expose. The
 * feed components only ever talk to this module, so wiring the real backend
 * later is a matter of replacing these bodies with HTTP calls — the return
 * shapes stay the same.
 */

interface StoredUser extends User {
  // Kept in memory only. The real app hashes and stores this on the server.
  password: string;
}

let idCounter = 100;
const nextId = (prefix: string) => `${prefix}_${++idCounter}`;

const clone = <T>(value: T): T =>
  typeof structuredClone === "function"
    ? structuredClone(value)
    : JSON.parse(JSON.stringify(value));

// Simulate network latency so loading states behave like the real thing.
const respond = <T>(value: T) =>
  new Promise<T>((resolve) => setTimeout(() => resolve(clone(value)), 120));

export const toPublicUser = (user: User): PublicUser => ({
  id: user.id,
  name: `${user.firstName} ${user.lastName}`.trim(),
  avatar: user.avatar,
});

const person = (
  id: string,
  name: string,
  avatar: string,
): PublicUser => ({ id, name, avatar });

// --- Seed data ---------------------------------------------------------------

const karim = person("u_1", "Karim Saif", "/assets/images/post_img.png");
const radovan = person("u_2", "Radovan SkillArena", "/assets/images/txt_img.png");
const steve = person("u_3", "Steve Jobs", "/assets/images/people1.png");

const users: StoredUser[] = [
  {
    id: "u_1",
    firstName: "Karim",
    lastName: "Saif",
    email: "karim@example.com",
    password: "password",
    avatar: "/assets/images/post_img.png",
  },
  {
    id: "u_2",
    firstName: "Radovan",
    lastName: "SkillArena",
    email: "radovan@example.com",
    password: "password",
    avatar: "/assets/images/txt_img.png",
  },
];

const now = Date.now();
const minutes = (m: number) => now - m * 60 * 1000;

let posts: Post[] = [
  {
    id: "p_1",
    author: karim,
    text: "Healthy Tracking App — early look at the dashboard. Feedback welcome!",
    image: "/assets/images/timeline_img.png",
    visibility: "public",
    createdAt: minutes(5),
    likes: [radovan, steve],
    comments: [
      {
        id: "c_1",
        author: radovan,
        text: "It is a long established fact that a reader will be distracted by the readable content of a page when looking at its layout.",
        createdAt: minutes(3),
        likes: [karim, steve],
        replies: [
          {
            id: "r_1",
            author: steve,
            text: "Agreed, the layout looks clean.",
            createdAt: minutes(2),
            likes: [karim],
          },
        ],
      },
    ],
  },
  {
    id: "p_2",
    author: radovan,
    text: "Shipped a small refactor today. Feels good to delete code.",
    visibility: "public",
    createdAt: minutes(40),
    likes: [karim],
    comments: [],
  },
];

// --- Auth --------------------------------------------------------------------

export function register(input: RegisterInput): Promise<AuthResult> {
  const email = input.email.trim().toLowerCase();
  if (users.some((u) => u.email.toLowerCase() === email)) {
    return Promise.reject(new Error("An account with this email already exists."));
  }
  const user: StoredUser = {
    id: nextId("u"),
    firstName: input.firstName.trim(),
    lastName: input.lastName.trim(),
    email,
    password: input.password,
    avatar: "/assets/images/profile.png",
  };
  users.push(user);
  return respond({ user: publicProfile(user), token: `mock-${user.id}` });
}

export function login(creds: Credentials): Promise<AuthResult> {
  const email = creds.email.trim().toLowerCase();
  const user = users.find(
    (u) => u.email.toLowerCase() === email && u.password === creds.password,
  );
  if (!user) {
    return Promise.reject(new Error("Invalid email or password."));
  }
  return respond({ user: publicProfile(user), token: `mock-${user.id}` });
}

/** Restore a session from a stored token (called on page load). */
export function userFromToken(token: string): Promise<User | null> {
  const id = token.replace(/^mock-/, "");
  const user = users.find((u) => u.id === id);
  return respond(user ? publicProfile(user) : null);
}

// Strip the password before a user leaves this module.
function publicProfile(user: StoredUser): User {
  const { password, ...rest } = user;
  return rest;
}

// --- Feed --------------------------------------------------------------------

export function listPosts(currentUserId: string): Promise<Post[]> {
  const visible = posts.filter(
    (p) => p.visibility === "public" || p.author.id === currentUserId,
  );
  const sorted = [...visible].sort((a, b) => b.createdAt - a.createdAt);
  return respond(sorted);
}

export function createPost(
  author: PublicUser,
  input: { text: string; image?: string; visibility: Visibility },
): Promise<Post> {
  const post: Post = {
    id: nextId("p"),
    author,
    text: input.text.trim(),
    image: input.image,
    visibility: input.visibility,
    createdAt: Date.now(),
    likes: [],
    comments: [],
  };
  posts.unshift(post);
  return respond(post);
}

export function togglePostLike(postId: string, user: PublicUser): Promise<Post> {
  const post = find(postId);
  post.likes = toggle(post.likes, user);
  return respond(post);
}

export function addComment(
  postId: string,
  author: PublicUser,
  text: string,
): Promise<Post> {
  const post = find(postId);
  const comment: Comment = {
    id: nextId("c"),
    author,
    text: text.trim(),
    createdAt: Date.now(),
    likes: [],
    replies: [],
  };
  post.comments.push(comment);
  return respond(post);
}

export function addReply(
  postId: string,
  commentId: string,
  author: PublicUser,
  text: string,
): Promise<Post> {
  const post = find(postId);
  const comment = findComment(post, commentId);
  const reply: Reply = {
    id: nextId("r"),
    author,
    text: text.trim(),
    createdAt: Date.now(),
    likes: [],
  };
  comment.replies.push(reply);
  return respond(post);
}

export function toggleCommentLike(
  postId: string,
  commentId: string,
  user: PublicUser,
): Promise<Post> {
  const post = find(postId);
  const comment = findComment(post, commentId);
  comment.likes = toggle(comment.likes, user);
  return respond(post);
}

export function toggleReplyLike(
  postId: string,
  commentId: string,
  replyId: string,
  user: PublicUser,
): Promise<Post> {
  const post = find(postId);
  const comment = findComment(post, commentId);
  const reply = comment.replies.find((r) => r.id === replyId);
  if (!reply) throw new Error("Reply not found");
  reply.likes = toggle(reply.likes, user);
  return respond(post);
}

// --- helpers -----------------------------------------------------------------

function find(postId: string): Post {
  const post = posts.find((p) => p.id === postId);
  if (!post) throw new Error("Post not found");
  return post;
}

function findComment(post: Post, commentId: string): Comment {
  const comment = post.comments.find((c) => c.id === commentId);
  if (!comment) throw new Error("Comment not found");
  return comment;
}

function toggle(likes: PublicUser[], user: PublicUser): PublicUser[] {
  return likes.some((l) => l.id === user.id)
    ? likes.filter((l) => l.id !== user.id)
    : [...likes, user];
}
