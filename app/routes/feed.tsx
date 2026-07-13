import { useCallback, useEffect, useState } from "react";
import * as api from "../lib/api";
import { RequireAuth, useAuth } from "../lib/auth";
import type { Post, PublicUser } from "../lib/types";
import Header from "../components/feed/Header";
import MobileHeader from "../components/feed/MobileHeader";
import MobileBottomNav from "../components/feed/MobileBottomNav";
import LeftSidebar from "../components/feed/LeftSidebar";
import RightSidebar from "../components/feed/RightSidebar";
import StoriesBar from "../components/feed/StoriesBar";
import CreatePost from "../components/feed/CreatePost";
import PostCard from "../components/feed/PostCard";
import SwitchingButton from "../components/feed/SwitchingButton";

export default function Feed() {
  return (
    <RequireAuth>
      <FeedContent />
    </RequireAuth>
  );
}

function FeedContent() {
  const { publicUser } = useAuth();
  const [posts, setPosts] = useState<Post[]>([]);
  const [loading, setLoading] = useState(true);
  const [cursor, setCursor] = useState<string | null>(null);
  const [loadingMore, setLoadingMore] = useState(false);
  // Dark mode is a plain class toggle on the layout root, not React state
  // the stylesheet reacts to — see _dark_wrapper in the base CSS.
  const [darkMode, setDarkMode] = useState(false);

  const me = publicUser as PublicUser; // guaranteed by RequireAuth

  useEffect(() => {
    let active = true;
    api.listPosts().then(({ posts: page, nextCursor }) => {
      if (!active) return;
      setPosts(page);
      setCursor(nextCursor);
      setLoading(false);
    });
    return () => {
      active = false;
    };
  }, []);

  async function loadMore() {
    if (!cursor || loadingMore) return;
    setLoadingMore(true);
    try {
      const { posts: page, nextCursor } = await api.listPosts(cursor);
      setPosts((prev) => [...prev, ...page]);
      setCursor(nextCursor);
    } finally {
      setLoadingMore(false);
    }
  }

  const toggleLike = useCallback(
    (postId: number) => {
      api.togglePostLike(postId).then(({ liked, likesCount }) => {
        setPosts((prev) =>
          prev.map((p) => {
            if (p.id !== postId) return p;
            // The toggle endpoint doesn't return an updated liker list, so
            // patch the embedded preview locally instead of refetching.
            const likedBy = liked
              ? [me, ...p.likedBy.filter((u) => u.id !== me.id)].slice(0, 5)
              : p.likedBy.filter((u) => u.id !== me.id);
            return { ...p, likedByMe: liked, likesCount, likedBy };
          }),
        );
      });
    },
    [me],
  );

  // comments_count only tracks top-level comments, so only bump it there —
  // a reply shouldn't move this number.
  const handleCommentAdded = useCallback((postId: number) => {
    setPosts((prev) =>
      prev.map((p) => (p.id === postId ? { ...p, commentsCount: p.commentsCount + 1 } : p)),
    );
  }, []);

  return (
    <div
      className={
        darkMode
          ? "_layout _layout_main_wrapper _dark_wrapper"
          : "_layout _layout_main_wrapper"
      }
    >
      <SwitchingButton
        dark={darkMode}
        onToggle={() => setDarkMode((prev) => !prev)}
      />
      <div className="_main_layout">
        <Header />
        <MobileHeader />
        <MobileBottomNav />
        <div className="container _custom_container">
          <div className="_layout_inner_wrap">
            <div className="row">
              <div className="col-xl-3 col-lg-3 col-md-12 col-sm-12">
                <LeftSidebar />
              </div>

              <div className="col-xl-6 col-lg-6 col-md-12 col-sm-12">
                <div className="_layout_middle_wrap">
                  <div className="_layout_middle_inner">
                    <StoriesBar />
                    <CreatePost
                      currentUser={me}
                      onCreate={(post) => setPosts((prev) => [post, ...prev])}
                    />

                    {loading ? (
                      <p className="_feed_loading">Loading posts...</p>
                    ) : posts.length === 0 ? (
                      <p className="_empty_feed">No posts yet. Be the first to share.</p>
                    ) : (
                      <>
                        {posts.map((post) => (
                          <PostCard
                            key={post.id}
                            post={post}
                            currentUser={me}
                            onToggleLike={toggleLike}
                            onCommentAdded={handleCommentAdded}
                          />
                        ))}
                        {cursor && (
                          <button
                            type="button"
                            className="_previous_comment_txt"
                            onClick={loadMore}
                            disabled={loadingMore}
                          >
                            {loadingMore ? "Loading..." : "Load more posts"}
                          </button>
                        )}
                      </>
                    )}
                  </div>
                </div>
              </div>

              <div className="col-xl-3 col-lg-3 col-md-12 col-sm-12">
                <RightSidebar />
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
