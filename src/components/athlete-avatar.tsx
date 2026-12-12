import { SoccerBall } from "./soccer";

/** Round athlete photo with a soccer-ball fallback. Signed URLs can't go through next/image. */
export function AthleteAvatar({ url, name, className = "size-24" }: { url: string | null; name: string; className?: string }) {
  if (url) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={url} alt={name} className={`${className} shrink-0 rounded-full object-cover ring-4 ring-accent/80`} />;
  }
  return (
    <span aria-hidden="true" className={`${className} grid shrink-0 place-items-center rounded-full bg-white/10 text-white/80 ring-4 ring-accent/80`}>
      <SoccerBall className="size-1/2" />
    </span>
  );
}
