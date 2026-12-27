import { useEffect, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { pulse, active, kinds, reward, type Post } from "@/lib/pulse";
import { DragonMascot } from "@/components/DragonSequenceWidget";
import { usePerformance } from "@/components/PerformanceProvider";
export function Delivery({ id, uid }: { id: string; uid: string }) {
  const qc = useQueryClient(),
    [closed, setClosed] = useState(false);
  const { mode, reducedMotion } = usePerformance();
  const post = useQuery({
    queryKey: ["pulse-popup", uid, id],
    queryFn: async () => {
      const posts = await pulse<Post[]>("feed", { id });
      if (!posts[0] || posts[0].seen || !active(posts[0])) return [];
      return (await pulse("popup", { id })) ? posts : [];
    },
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
    retry: false,
    staleTime: 0,
    gcTime: 0,
  }).data?.[0];
  useEffect(() => {
    if (!post || post.seen || !active(post)) return;

    const timer = setInterval(() => {
      if (!active(post)) setClosed(true);
    }, 1000);
    return () => clearInterval(timer);
  }, [id, post]);
  function close() {
    setClosed(true);
    void qc.invalidateQueries({ queryKey: ["notifications", uid] });
  }
  if (!post || closed || post.seen || !active(post)) return null;
  return (
    <Dialog open onOpenChange={close}>
      <DialogContent className="max-h-[85dvh] overflow-y-auto border-primary/40 bg-gradient-to-b from-card to-background">
        {reward(post) && (
          <div className="mx-auto w-32">
            {mode !== "light" && !reducedMotion ? (
              <DragonMascot stage={1} happy />
            ) : (
              <span className="text-sm font-semibold text-primary">Fagulha trouxe um presente</span>
            )}
          </div>
        )}
        <span className="text-xs uppercase tracking-widest text-primary">
          Eternal Pulse · {kinds[post.kind]}
        </span>
        <DialogTitle className="break-words">{post.title}</DialogTitle>
        {post.image && (
          <img
            className="max-h-52 w-full rounded-xl object-contain"
            alt=""
            referrerPolicy="no-referrer"
            src={post.image}
          />
        )}
        <DialogDescription className="whitespace-pre-wrap break-words">
          {post.body}
        </DialogDescription>
        <Link
          to="/pulse"
          hash={id}
          onClick={close}
          className="gradient-eternal rounded-xl p-3 text-center font-bold text-primary-foreground"
        >
          {reward(post) ? "Abrir presente" : "Ver publicação"}
        </Link>
      </DialogContent>
    </Dialog>
  );
}
