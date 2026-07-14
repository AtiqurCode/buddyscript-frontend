import { useState } from "react";
import * as api from "../../lib/api";
import type { Comment, Post, PublicUser, Reply } from "../../lib/types";
import { timeAgo } from "../../lib/time";
import CommentInput from "./CommentInput";

interface PostCardProps {
  post: Post;
  currentUser: PublicUser;
  onToggleLike: (postId: number) => void;
  onCommentAdded: (postId: number, delta?: number) => void;
}

/** One comment's lazily-loaded replies, keyed by comment id in PostCard's state. */
interface ReplyThread {
  replies: Reply[];
  cursor: string | null;
  loading: boolean;
}

/** Handlers for the comment/reply tree, local to one post's card. */
interface CommentActions {
  addReply: (commentId: number, text: string) => Promise<void>;
  toggleCommentLike: (commentId: number) => void;
  toggleReplyLike: (commentId: number, replyId: number) => void;
  repliesFor: (commentId: number) => ReplyThread | undefined;
  onToggleReplies: (commentId: number) => void;
  onLoadMoreReplies: (commentId: number) => void;
}

/** Flips a like/unlike locally — applying it twice is its own inverse, which
 *  is what makes it reusable for both the optimistic update and its rollback. */
function flipLike<T extends { likedByMe: boolean; likesCount: number }>(item: T): T {
  const likedByMe = !item.likedByMe;
  return { ...item, likedByMe, likesCount: item.likesCount + (likedByMe ? 1 : -1) };
}

/**
 * Thumb + heart icons and a count that reveals who liked, on click. The
 * liker list isn't sent with every comment/post — it's fetched on demand
 * the first time the count is opened, then cached for the rest of this
 * card's lifetime.
 */
function Reactions({
  count,
  fetchLikers,
}: {
  count: number;
  fetchLikers: () => Promise<PublicUser[]>;
}) {
  const [open, setOpen] = useState(false);
  const [likers, setLikers] = useState<PublicUser[] | null>(null);
  const [loading, setLoading] = useState(false);

  if (count === 0) return null;

  async function toggleOpen() {
    const next = !open;
    setOpen(next);
    if (next && likers === null) {
      setLoading(true);
      try {
        setLikers(await fetchLikers());
      } finally {
        setLoading(false);
      }
    }
  }

  return (
    <div className="_total_reactions">
      <div className="_total_react">
        <span className="_reaction_like">
          <svg
            xmlns="http://www.w3.org/2000/svg"
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M14 9V5a3 3 0 0 0-3-3l-4 9v11h11.28a2 2 0 0 0 2-1.7l1.38-9a2 2 0 0 0-2-2.3zM7 22H4a2 2 0 0 1-2-2v-7a2 2 0 0 1 2-2h3" />
          </svg>
        </span>
        <span className="_reaction_heart">
          <svg
            xmlns="http://www.w3.org/2000/svg"
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
          </svg>
        </span>
      </div>
      <span
        className="_total cursor-pointer"
        style={{ position: "relative" }}
        onClick={toggleOpen}
      >
        {count}
        {open && (
          <ul className="_likers_pop" style={{ position: "absolute", zIndex: 5 }}>
            {loading && <li>Loading...</li>}
            {likers?.map((l) => (
              <li key={l.id}>{l.name}</li>
            ))}
          </ul>
        )}
      </span>
    </div>
  );
}

function ReplyRow({
  reply,
  commentId,
  actions,
}: {
  reply: Reply;
  commentId: number;
  actions: CommentActions;
}) {
  return (
    <div className="_comment_main">
      <div className="_comment_image">
        <img
          src={reply.author.avatar}
          alt={reply.author.name}
          className="_comment_img1"
          loading="lazy"
        />
      </div>
      <div className="_comment_area">
        <div className="_comment_details">
          <div className="_comment_details_top">
            <div className="_comment_name">
              <h4 className="_comment_name_title">{reply.author.name}</h4>
            </div>
          </div>
          <div className="_comment_status">
            <p className="_comment_status_text">
              <span>{reply.text}</span>
            </p>
          </div>
          <Reactions
            count={reply.likesCount}
            fetchLikers={() => api.listCommentLikers(reply.id)}
          />
          <div className="_comment_reply">
            <div className="_comment_reply_num">
              <ul className="_comment_reply_list">
                <li>
                  <button
                    type="button"
                    className={`_reply_action ${reply.likedByMe ? "_is_liked" : ""}`}
                    onClick={() => actions.toggleReplyLike(commentId, reply.id)}
                  >
                    {reply.likedByMe ? "Liked" : "Like"}
                  </button>
                </li>
                <li>
                  <span>Share</span>
                </li>
                <li>
                  <span className="_time_link">{timeAgo(reply.createdAt)}</span>
                </li>
              </ul>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function CommentRow({
  comment,
  currentUser,
  actions,
}: {
  comment: Comment;
  currentUser: PublicUser;
  actions: CommentActions;
}) {
  const [replying, setReplying] = useState(false);
  const thread = actions.repliesFor(comment.id);

  return (
    <div className="_comment_main">
      <div className="_comment_image">
        <img
          src={comment.author.avatar}
          alt={comment.author.name}
          className="_comment_img1"
          loading="lazy"
        />
      </div>
      <div className="_comment_area">
        <div className="_comment_details">
          <div className="_comment_details_top">
            <div className="_comment_name">
              <h4 className="_comment_name_title">{comment.author.name}</h4>
            </div>
          </div>
          <div className="_comment_status">
            <p className="_comment_status_text">
              <span>{comment.text}</span>
            </p>
          </div>
          <Reactions
            count={comment.likesCount}
            fetchLikers={() => api.listCommentLikers(comment.id)}
          />
          <div className="_comment_reply">
            <div className="_comment_reply_num">
              <ul className="_comment_reply_list">
                <li>
                  <button
                    type="button"
                    className={`_reply_action ${comment.likedByMe ? "_is_liked" : ""}`}
                    onClick={() => actions.toggleCommentLike(comment.id)}
                  >
                    {comment.likedByMe ? "Liked" : "Like"}
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    className="_reply_action"
                    onClick={() => setReplying((r) => !r)}
                  >
                    Reply
                  </button>
                </li>
                <li>
                  <span>Share</span>
                </li>
                <li>
                  <span className="_time_link">{timeAgo(comment.createdAt)}</span>
                </li>
              </ul>
            </div>
          </div>
        </div>

        {/* Replies aren't sent with the comment — only a count. They only
            load once expanded, via GET /comments/{id}/replies. */}
        {!thread && comment.replyCount > 0 && (
          <div className="_previous_comment">
            <button
              type="button"
              className="_previous_comment_txt"
              onClick={() => actions.onToggleReplies(comment.id)}
            >
              View {comment.replyCount} {comment.replyCount === 1 ? "reply" : "replies"}
            </button>
          </div>
        )}

        {thread?.replies.map((reply) => (
          <ReplyRow key={reply.id} reply={reply} commentId={comment.id} actions={actions} />
        ))}

        {thread && thread.cursor && (
          <div className="_previous_comment">
            <button
              type="button"
              className="_previous_comment_txt"
              onClick={() => actions.onLoadMoreReplies(comment.id)}
              disabled={thread.loading}
            >
              {thread.loading ? "Loading..." : "View more replies"}
            </button>
          </div>
        )}

        {replying && (
          <CommentInput
            currentUser={currentUser}
            placeholder="Write a reply"
            onSubmit={async (text) => {
              await actions.addReply(comment.id, text);
              setReplying(false);
            }}
          />
        )}
      </div>
    </div>
  );
}

// Menu items are display-only — none of these actions are wired up.
const postMenuItems = [
  {
    label: "Save Post",
    icon: (
      <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" fill="none" viewBox="0 0 18 18">
        <path
          stroke="#1890FF"
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth="1.2"
          d="M14.25 15.75L9 12l-5.25 3.75v-12a1.5 1.5 0 011.5-1.5h7.5a1.5 1.5 0 011.5 1.5v12z"
        />
      </svg>
    ),
  },
  {
    label: "Turn On Notification",
    icon: (
      <svg xmlns="http://www.w3.org/2000/svg" width="20" height="22" fill="none" viewBox="0 0 20 22">
        <path
          fill="#377DFF"
          fillRule="evenodd"
          d="M7.547 19.55c.533.59 1.218.915 1.93.915.714 0 1.403-.324 1.938-.916a.777.777 0 011.09-.056c.318.284.344.77.058 1.084-.832.917-1.927 1.423-3.086 1.423h-.002c-1.155-.001-2.248-.506-3.077-1.424a.762.762 0 01.057-1.083.774.774 0 011.092.057zM9.527 0c4.58 0 7.657 3.543 7.657 6.85 0 1.702.436 2.424.899 3.19.457.754.976 1.612.976 3.233-.36 4.14-4.713 4.478-9.531 4.478-4.818 0-9.172-.337-9.528-4.413-.003-1.686.515-2.544.973-3.299l.161-.27c.398-.679.737-1.417.737-2.918C1.871 3.543 4.948 0 9.528 0zm0 1.535c-3.6 0-6.11 2.802-6.11 5.316 0 2.127-.595 3.11-1.12 3.978-.422.697-.755 1.247-.755 2.444.173 1.93 1.455 2.944 7.986 2.944 6.494 0 7.817-1.06 7.988-3.01-.003-1.13-.336-1.681-.757-2.378-.526-.868-1.12-1.851-1.12-3.978 0-2.514-2.51-5.316-6.111-5.316z"
          clipRule="evenodd"
        />
      </svg>
    ),
  },
  {
    label: "Hide",
    icon: (
      <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" fill="none" viewBox="0 0 18 18">
        <path
          stroke="#1890FF"
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth="1.2"
          d="M14.25 2.25H3.75a1.5 1.5 0 00-1.5 1.5v10.5a1.5 1.5 0 001.5 1.5h10.5a1.5 1.5 0 001.5-1.5V3.75a1.5 1.5 0 00-1.5-1.5zM6.75 6.75l4.5 4.5M11.25 6.75l-4.5 4.5"
        />
      </svg>
    ),
  },
  {
    label: "Edit Post",
    icon: (
      <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" fill="none" viewBox="0 0 18 18">
        <path
          stroke="#1890FF"
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth="1.2"
          d="M8.25 3H3a1.5 1.5 0 00-1.5 1.5V15A1.5 1.5 0 003 16.5h10.5A1.5 1.5 0 0015 15V9.75"
        />
        <path
          stroke="#1890FF"
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth="1.2"
          d="M13.875 1.875a1.591 1.591 0 112.25 2.25L9 11.25 6 12l.75-3 7.125-7.125z"
        />
      </svg>
    ),
  },
  {
    label: "Delete Post",
    icon: (
      <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" fill="none" viewBox="0 0 18 18">
        <path
          stroke="#1890FF"
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth="1.2"
          d="M2.25 4.5h13.5M6 4.5V3a1.5 1.5 0 011.5-1.5h3A1.5 1.5 0 0112 3v1.5m2.25 0V15a1.5 1.5 0 01-1.5 1.5h-7.5a1.5 1.5 0 01-1.5-1.5V4.5h10.5zM7.5 8.25v4.5M10.5 8.25v4.5"
        />
      </svg>
    ),
  },
];

export default function PostCard({
  post,
  currentUser,
  onToggleLike,
  onCommentAdded,
}: PostCardProps) {
  const [menuOpen, setMenuOpen] = useState(false);

  // Seeded from the single latest comment embedded in the feed response —
  // no request needed just to show it. Grows (oldest-first) as "view
  // previous comments" loads more, or as new comments are added below.
  const [comments, setComments] = useState<Comment[]>(post.latestComment ? [post.latestComment] : []);
  const [commentsCursor, setCommentsCursor] = useState<string | null>(null);
  const [hasMorePrevious, setHasMorePrevious] = useState(post.commentsCount > comments.length);
  const [loadingComments, setLoadingComments] = useState(false);

  const [repliesByComment, setRepliesByComment] = useState<Record<number, ReplyThread>>({});

  async function loadPreviousComments() {
    if (loadingComments || !hasMorePrevious) return;
    setLoadingComments(true);
    try {
      const { comments: page, nextCursor } = await api.listComments(post.id, commentsCursor);
      setComments((prev) => {
        const known = new Set(prev.map((c) => c.id));
        // The API returns newest-first; only the ones not already shown
        // (the pinned latest one duplicates into the first page) go in,
        // reversed to oldest-first and prepended above what's shown.
        const fresh = page.filter((c) => !known.has(c.id)).reverse();
        return [...fresh, ...prev];
      });
      setCommentsCursor(nextCursor);
      setHasMorePrevious(nextCursor !== null);
    } finally {
      setLoadingComments(false);
    }
  }

  async function handleAddComment(text: string) {
    const tempId = -Date.now();
    const optimistic: Comment = {
      id: tempId,
      author: currentUser,
      text,
      createdAt: Date.now(),
      likesCount: 0,
      likedByMe: false,
      replyCount: 0,
    };
    setComments((prev) => [...prev, optimistic]);
    onCommentAdded(post.id);
    try {
      const comment = await api.addComment(post.id, text);
      setComments((prev) => prev.map((c) => (c.id === tempId ? comment : c)));
    } catch (err) {
      setComments((prev) => prev.filter((c) => c.id !== tempId));
      onCommentAdded(post.id, -1);
      throw err;
    }
  }

  const commentActions: CommentActions = {
    addReply: async (commentId, text) => {
      const tempId = -Date.now();
      const optimistic: Reply = {
        id: tempId,
        author: currentUser,
        text,
        createdAt: Date.now(),
        likesCount: 0,
        likedByMe: false,
      };
      setComments((prev) =>
        prev.map((c) => (c.id === commentId ? { ...c, replyCount: c.replyCount + 1 } : c)),
      );
      setRepliesByComment((prev) => {
        const thread = prev[commentId];
        return {
          ...prev,
          [commentId]: thread
            ? { ...thread, replies: [...thread.replies, optimistic] }
            : { replies: [optimistic], cursor: null, loading: false },
        };
      });
      try {
        const reply = await api.addReply(commentId, text);
        setRepliesByComment((prev) => {
          const thread = prev[commentId];
          if (!thread) return prev;
          return {
            ...prev,
            [commentId]: {
              ...thread,
              replies: thread.replies.map((r) => (r.id === tempId ? reply : r)),
            },
          };
        });
      } catch (err) {
        setComments((prev) =>
          prev.map((c) => (c.id === commentId ? { ...c, replyCount: c.replyCount - 1 } : c)),
        );
        setRepliesByComment((prev) => {
          const thread = prev[commentId];
          if (!thread) return prev;
          return { ...prev, [commentId]: { ...thread, replies: thread.replies.filter((r) => r.id !== tempId) } };
        });
        throw err;
      }
    },
    toggleCommentLike: (commentId) => {
      setComments((prev) => prev.map((c) => (c.id === commentId ? flipLike(c) : c)));
      api
        .toggleCommentLike(commentId)
        .then(({ liked, likesCount }) => {
          setComments((prev) =>
            prev.map((c) => (c.id === commentId ? { ...c, likedByMe: liked, likesCount } : c)),
          );
        })
        .catch(() => {
          setComments((prev) => prev.map((c) => (c.id === commentId ? flipLike(c) : c)));
        });
    },
    toggleReplyLike: (commentId, replyId) => {
      const patch = (updater: (r: Reply) => Reply) =>
        setRepliesByComment((prev) => {
          const thread = prev[commentId];
          if (!thread) return prev;
          return {
            ...prev,
            [commentId]: {
              ...thread,
              replies: thread.replies.map((r) => (r.id === replyId ? updater(r) : r)),
            },
          };
        });

      patch(flipLike);
      api
        .toggleCommentLike(replyId)
        .then(({ liked, likesCount }) => {
          patch((r) => ({ ...r, likedByMe: liked, likesCount }));
        })
        .catch(() => {
          patch(flipLike);
        });
    },
    repliesFor: (commentId) => repliesByComment[commentId],
    onToggleReplies: (commentId) => {
      setRepliesByComment((prev) => ({ ...prev, [commentId]: { replies: [], cursor: null, loading: true } }));
      api.listReplies(commentId).then(({ replies, nextCursor }) => {
        setRepliesByComment((prev) => ({ ...prev, [commentId]: { replies, cursor: nextCursor, loading: false } }));
      });
    },
    onLoadMoreReplies: (commentId) => {
      const thread = repliesByComment[commentId];
      if (!thread || thread.loading || !thread.cursor) return;
      setRepliesByComment((prev) => ({ ...prev, [commentId]: { ...thread, loading: true } }));
      api.listReplies(commentId, thread.cursor).then(({ replies, nextCursor }) => {
        setRepliesByComment((prev) => ({
          ...prev,
          [commentId]: { replies: [...thread.replies, ...replies], cursor: nextCursor, loading: false },
        }));
      });
    },
  };

  const hiddenCount = Math.max(0, post.commentsCount - comments.length);

  return (
    <div className="_feed_inner_timeline_post_area _b_radious6 _padd_b24 _padd_t24 _mar_b16">
      <div className="_feed_inner_timeline_content _padd_r24 _padd_l24">
        <div className="_feed_inner_timeline_post_top">
          <div className="_feed_inner_timeline_post_box">
            <div className="_feed_inner_timeline_post_box_image">
              <img src={post.author.avatar} alt={post.author.name} className="_post_img" />
            </div>
            <div className="_feed_inner_timeline_post_box_txt">
              <h4 className="_feed_inner_timeline_post_box_title">{post.author.name}</h4>
              <p className="_feed_inner_timeline_post_box_para">
                {timeAgo(post.createdAt)} .{" "}
                <a href="#0">{post.visibility === "public" ? "Public" : "Private"}</a>
              </p>
            </div>
          </div>
          <div className="_feed_inner_timeline_post_box_dropdown">
            <div className="_feed_timeline_post_dropdown">
              <button
                type="button"
                className="_feed_timeline_post_dropdown_link"
                onClick={() => setMenuOpen((o) => !o)}
              >
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  width="4"
                  height="17"
                  fill="none"
                  viewBox="0 0 4 17"
                >
                  <circle cx="2" cy="2" r="2" fill="#C4C4C4" />
                  <circle cx="2" cy="8" r="2" fill="#C4C4C4" />
                  <circle cx="2" cy="15" r="2" fill="#C4C4C4" />
                </svg>
              </button>
            </div>
            {/* Hidden via opacity in the base CSS until "show" is added. */}
            <div
              className={`_feed_timeline_dropdown _timeline_dropdown${menuOpen ? " show" : ""}`}
            >
              <ul className="_feed_timeline_dropdown_list">
                {postMenuItems.map((item) => (
                  <li className="_feed_timeline_dropdown_item" key={item.label}>
                    <a href="#0" className="_feed_timeline_dropdown_link">
                      <span>{item.icon}</span>
                      {item.label}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>

        {post.text && <h4 className="_feed_inner_timeline_post_title">{post.text}</h4>}
        {post.image && (
          <div className="_feed_inner_timeline_image">
            <img src={post.image} alt="" className="_time_img" loading="lazy" />
          </div>
        )}
      </div>

      <div className="_feed_inner_timeline_total_reacts _padd_r24 _padd_l24 _mar_b26">
        <div className="_feed_inner_timeline_total_reacts_image">
          {post.likesCount > 0 && (
            <>
              {post.likedBy.map((liker, i) => (
                <img
                  key={liker.id}
                  src={liker.avatar}
                  alt={liker.name}
                  title={liker.name}
                  loading="lazy"
                  className={`${i === 0 ? "_react_img1" : "_react_img"}${
                    i >= 2 ? " _rect_img_mbl_none" : ""
                  }`}
                />
              ))}
              <p className="_feed_inner_timeline_total_reacts_para">{post.likesCount}</p>
            </>
          )}
        </div>
        <div className="_feed_inner_timeline_total_reacts_txt">
          <p className="_feed_inner_timeline_total_reacts_para1">
            <a href="#0">
              <span>{post.commentsCount}</span> Comment
              {post.commentsCount === 1 ? "" : "s"}
            </a>
          </p>
          <p className="_feed_inner_timeline_total_reacts_para2">
            <span>0</span> Share
          </p>
        </div>
      </div>

      <div className="_feed_inner_timeline_reaction">
        <button
          type="button"
          className={`_feed_inner_timeline_reaction_emoji _feed_reaction${
            post.likedByMe ? " _feed_reaction_active" : ""
          }`}
          onClick={() => onToggleLike(post.id)}
        >
          <span className="_feed_inner_timeline_reaction_link">
            <span>
              <svg
                xmlns="http://www.w3.org/2000/svg"
                width="19"
                height="19"
                fill="none"
                viewBox="0 0 19 19"
              >
                <path fill="#FFCC4D" d="M9.5 19a9.5 9.5 0 100-19 9.5 9.5 0 000 19z" />
                <path
                  fill="#664500"
                  d="M9.5 11.083c-1.912 0-3.181-.222-4.75-.527-.358-.07-1.056 0-1.056 1.055 0 2.111 2.425 4.75 5.806 4.75 3.38 0 5.805-2.639 5.805-4.75 0-1.055-.697-1.125-1.055-1.055-1.57.305-2.838.527-4.75.527z"
                />
                <path
                  fill="#fff"
                  d="M4.75 11.611s1.583.528 4.75.528 4.75-.528 4.75-.528-1.056 2.111-4.75 2.111-4.75-2.11-4.75-2.11z"
                />
                <path
                  fill="#664500"
                  d="M6.333 8.972c.729 0 1.32-.827 1.32-1.847s-.591-1.847-1.32-1.847c-.729 0-1.32.827-1.32 1.847s.591 1.847 1.32 1.847zM12.667 8.972c.729 0 1.32-.827 1.32-1.847s-.591-1.847-1.32-1.847c-.729 0-1.32.827-1.32 1.847s.591 1.847 1.32 1.847z"
                />
              </svg>{" "}
              {/* Single reaction type, shown as "Haha" once active — there's
                  no separate emoji picker, just like/unlike under the hood. */}
              {post.likedByMe ? "Haha" : "Like"}
            </span>
          </span>
        </button>
        <button type="button" className="_feed_inner_timeline_reaction_comment _feed_reaction">
          <span className="_feed_inner_timeline_reaction_link">
            <span>
              <svg
                className="_reaction_svg"
                xmlns="http://www.w3.org/2000/svg"
                width="21"
                height="21"
                fill="none"
                viewBox="0 0 21 21"
              >
                <path
                  stroke="#000"
                  d="M1 10.5c0-.464 0-.696.009-.893A9 9 0 019.607 1.01C9.804 1 10.036 1 10.5 1v0c.464 0 .696 0 .893.009a9 9 0 018.598 8.598c.009.197.009.429.009.893v6.046c0 1.36 0 2.041-.317 2.535a2 2 0 01-.602.602c-.494.317-1.174.317-2.535.317H10.5c-.464 0-.696 0-.893-.009a9 9 0 01-8.598-8.598C1 11.196 1 10.964 1 10.5v0z"
                />
                <path
                  stroke="#000"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M6.938 9.313h7.125M10.5 14.063h3.563"
                />
              </svg>{" "}
              Comment
            </span>
          </span>
        </button>
        <button type="button" className="_feed_inner_timeline_reaction_share _feed_reaction">
          <span className="_feed_inner_timeline_reaction_link">
            <span>
              <svg
                className="_reaction_svg"
                xmlns="http://www.w3.org/2000/svg"
                width="24"
                height="21"
                fill="none"
                viewBox="0 0 24 21"
              >
                <path
                  stroke="#000"
                  strokeLinejoin="round"
                  d="M23 10.5L12.917 1v5.429C3.267 6.429 1 13.258 1 20c2.785-3.52 5.248-5.429 11.917-5.429V20L23 10.5z"
                />
              </svg>{" "}
              Share
            </span>
          </span>
        </button>
      </div>

      <div className="_feed_inner_timeline_cooment_area">
        <CommentInput currentUser={currentUser} onSubmit={handleAddComment} />
      </div>

      <div className="_timline_comment_main">
        {hasMorePrevious && (
          <div className="_previous_comment">
            <button
              type="button"
              className="_previous_comment_txt"
              onClick={loadPreviousComments}
              disabled={loadingComments}
            >
              {loadingComments
                ? "Loading..."
                : `View ${hiddenCount} previous comment${hiddenCount === 1 ? "" : "s"}`}
            </button>
          </div>
        )}
        {comments.map((comment) => (
          <CommentRow
            key={comment.id}
            comment={comment}
            currentUser={currentUser}
            actions={commentActions}
          />
        ))}
      </div>
    </div>
  );
}
