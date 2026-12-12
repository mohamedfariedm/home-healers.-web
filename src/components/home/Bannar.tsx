import Image from "next/image";
import { toSecureMediaUrl } from "@/lib/image-url";

function Banner({ banner }: { banner: any }) {

  const src = toSecureMediaUrl(banner?.attachment?.original);

  return (
    <div
      className="mx-4 my-8 overflow-hidden rounded-2xl sm:mx-6 sm:my-14 sm:rounded-[24px] lg:mx-auto lg:max-w-7xl"
    >
      {src ? (
        <div className="relative aspect-[16/6] w-full min-h-[140px] sm:min-h-[180px] reveal">
          <Image
            src={src}
            alt="Banner"
            fill
            sizes="(max-width: 1280px) 100vw, 1280px"
            className="object-cover object-center"
            quality={70}
          />
        </div>
      ) : null}
    </div>
  );
}

export default Banner;
