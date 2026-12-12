import { Star } from "lucide-react";
import React from "react";

const AppRating= ({locale}: {locale: string}) => {
  return (
    <div className="flex flex-col sm:flex-row gap-4 items-center justify-start w-full">
      <div className="flex items-center">
        <img
          src="/assets/images/homehellers/rating.webp"
          alt="User avatars"
          width={216}
          height={66}
          loading="lazy"
          decoding="async"
          className="w-full max-w-[216px] h-auto"
        />
      </div>
      <div className="flex flex-col gap-2 items-start">
      <div className="flex gap-2 items-center">
          <span className="  text-sm text-[#1e1e1e] text-right whitespace-nowrap">
            4.5/5.0
          </span>
          <div className="flex gap-1 items-center reveal">
{[...Array(5)].map((_, i) => (
  <div key={i} className="motion-safe:animate-[star-pulse_2s_ease-in-out_infinite]" style={{ animationDelay: `${i * 0.2}s` }}>
    <Star className="w-5 h-5 text-yellow-400 fill-yellow-400" />
  </div>
))}
</div>  
        </div>
        <span className="  text-sm font-bold text-[#1e1e1e] text-right whitespace-nowrap">
          {locale === "ar" ? "اكتر من 5000+ مستخدم" : "Over 5000+ Users"}
        </span>
      </div>      
    </div>
  );
};

export default AppRating;
