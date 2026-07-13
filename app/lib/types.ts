export type Visibility = "public" | "private";

export interface User {
  id: number;
  firstName: string;
  lastName: string;
  email: string;
  avatar: string;
}

/** The subset of a user we attach to posts, comments and likes. */
export interface PublicUser {
  id: number;
  name: string;
  avatar: string;
}

export interface Reply {
  id: number;
  author: PublicUser;
  text: string;
  createdAt: number;
  likesCount: number;
  likedByMe: boolean;
}

export interface Comment extends Reply {
  replies: Reply[];
}

export interface Post {
  id: number;
  author: PublicUser;
  text: string;
  image?: string;
  visibility: Visibility;
  createdAt: number;
  likesCount: number;
  commentsCount: number;
  likedByMe: boolean;
  /** Preview of who liked (most recent 5) — embedded with the post, not the full list. */
  likedBy: PublicUser[];
}

export interface Credentials {
  email: string;
  password: string;
}

export interface RegisterInput {
  firstName: string;
  lastName: string;
  email: string;
  password: string;
}

export interface AuthResult {
  user: User;
  token: string;
}
