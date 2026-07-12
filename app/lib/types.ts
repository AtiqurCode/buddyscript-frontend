export type Visibility = "public" | "private";

export interface User {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  avatar: string;
}

/** The subset of a user we attach to posts, comments and likes. */
export interface PublicUser {
  id: string;
  name: string;
  avatar: string;
}

export interface Reply {
  id: string;
  author: PublicUser;
  text: string;
  createdAt: number;
  likes: PublicUser[];
}

export interface Comment {
  id: string;
  author: PublicUser;
  text: string;
  createdAt: number;
  likes: PublicUser[];
  replies: Reply[];
}

export interface Post {
  id: string;
  author: PublicUser;
  text: string;
  image?: string;
  visibility: Visibility;
  createdAt: number;
  likes: PublicUser[];
  comments: Comment[];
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
