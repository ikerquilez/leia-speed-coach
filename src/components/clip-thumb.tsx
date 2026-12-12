import { ClipsIcon } from "@/components/icons";

/** Square preview of a clip or photo; an icon when there's no preview image. */
export function ClipThumb({ src, photo, className = "size-11" }: { src?: string; photo?: boolean; className?: string }) {
  return src ? (
    // eslint-disable-next-line @next/next/no-img-element -- private, short-lived signed URL
    <img src={src} alt="" loading="lazy" className={`${className} shrink-0 rounded-xl bg-surface-2 object-cover`} />
  ) : (
    <span className={`${className} grid shrink-0 place-items-center rounded-xl bg-accent-soft text-accent`}>
      {photo ? <span className="text-[0.65rem] font-semibold uppercase">Photo</span> : <ClipsIcon className="size-5" />}
    </span>
  );
}
