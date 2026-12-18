// import { MessageSquare, Heart } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { DEFAULT_PROFILE_PICTURE } from "@/utils/constants";
import { StarDisplay } from "@/components/stars";

type ReviewRaw = {
  id: number;
  show_id: number;
  rating: number;
  comment: string | null;
  users: { username: string; profile_picture: string | null } | { username: string; profile_picture: string | null }[] | null;
  shows: { name: string } | { name: string }[] | null;
};

type ReviewItem = ReviewRaw;

function firstRelation<T>(value: T | T[] | null): T | null {
  return Array.isArray(value) ? (value[0] ?? null) : value;
}

export function ReviewCard({ review }: { review: ReviewItem }) {
  const user = firstRelation(review.users) ?? { username: "Unknown User", profile_picture: null };
  const show = firstRelation(review.shows) ?? { name: "Unknown Show" };

  return (
    <Link key={review.id} href={`/shows/${review.show_id}`} className="flex flex-col border max-w-sm border-white/10 bg-neutral-900/20 hover:bg-neutral-900/30 rounded-2xl w-full min-h-54 shadow-sm p-4 shadow-black/80 transition-colors">
      <div className="flex gap-4 items-center justify-between border-b border-white/5 pb-3 mb-2.5">
        <div className="flex gap-3.5 items-center">
          <div className="w-8 h-8">
            <Image src={user?.profile_picture ?? DEFAULT_PROFILE_PICTURE} alt="User Avatar" width={32} height={32} sizes="32px" className="rounded-full w-full h-full object-cover" />
          </div>
          <div className="font-medium text-white/80 text-base ">@{user?.username}</div>
        </div>
        <StarDisplay rating={review.rating} />
      </div>
      <div className="flex flex-col justify-between grow">
        <p className="wrap-anywhere min-w-0 text-white/70 pb-4 text-base ">{review.comment}</p>
        <span className="flex w-full justify-center gap-2 text-white/40 text-sm italic">- {show.name} -</span>
      </div>
    </Link>
  );
}

export default function ReviewSection({ reviews }: { reviews: ReviewItem[] }) {
  return (
    <section className="relative z-30 w-full py-16 overflow-hidden flex flex-col bg-background">
      <h2 className="text-6xl tracking-tighter opacity-90 font-semibold text-center pb-8">
        <strong className="gradient-text bg-clip-text text-white/70 font-semibold">Reviews </strong>
        by Community
      </h2>
      <div className="gap-1 pb-4">
        <div className="grid grid-cols-[repeat(auto-fill,minmax(300px,1fr))] place-items-center justify-center gap-4 px-4 sm:px-12">
          {reviews
            ?.filter((r) => r.comment)
            .slice(0, 3)
            .map((review) => {
              return <ReviewCard key={review.id} review={review} />;
            })}
        </div>
      </div>
    </section>
  );
}
