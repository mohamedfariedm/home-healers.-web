import { ArrowLeft, CheckCircle2 } from "lucide-react";
import Link from "next/link";
import { plainText } from "@/lib/plain-text";

interface Post {
  id: number;
  title: string;
  description?: string;
  section_id: number;
  active: number;
  created_at: string;
  updated_at: string;
}

interface Section {
  id: number;
  title: string;
  slug: string | null;
  page_id: number;
  Posts: Post[];
  active: number;
  priority: number;
  created_at: string;
  updated_at: string;
}

interface CardProps {
  locale: string;
  section: Section;
}

const ICONS = [
  "/assets/images/homepage/card-icon-1.svg",
  "/assets/images/homepage/card-icon-2.svg",
  "/assets/images/homepage/card-icon-3.svg",
];

function Card({ locale, section }: CardProps) {
  const mainPost =
    section?.Posts.find((post) => post.description) || section?.Posts[0];
  const cardPosts = section?.Posts.filter(
    (post) => !post.description && post.id !== mainPost?.id
  ).slice(0, 3);

  const title = plainText(mainPost?.title || section?.title, locale);

  return (
    <section className="section-shell section-y">
      <div className="relative isolate grid items-center gap-10 overflow-hidden rounded-4xl border border-line-soft bg-ice-gradient p-6 sm:p-10 lg:grid-cols-2 lg:gap-14 lg:p-14">
        <div aria-hidden className="pointer-events-none absolute -end-24 -top-24 -z-10 size-80 rounded-full bg-sky/20 blur-3xl" />

        <div className="flex flex-col gap-6 reveal">
          <span className="hh-eyebrow w-fit">
            {locale === "ar" ? "الكارت الطبي" : "Medical card"}
          </span>
          {title ? <h2 className="text-heading-lg text-brand">{title}</h2> : null}
          {mainPost?.description ? (
            <p className="max-w-xl text-body-lg text-ink-soft">{mainPost.description}</p>
          ) : null}

          {cardPosts?.length ? (
            <ul className="flex flex-col gap-3">
              {cardPosts.map((post, index) => (
                <li key={post.id} className="flex items-center gap-4 rounded-2xl bg-white p-3 pe-4 shadow-card ring-1 ring-line-soft">
                  <span className="inline-flex size-12 shrink-0 items-center justify-center rounded-xl bg-brand-gradient" aria-hidden>
                    <span className="size-7 bg-contain bg-center bg-no-repeat" style={{ backgroundImage: `url(${ICONS[index % ICONS.length]})` }} />
                  </span>
                  <span className="flex-1 text-body font-semibold text-ink">{post.title}</span>
                  <CheckCircle2 className="size-5 shrink-0 text-success" aria-hidden />
                </li>
              ))}
            </ul>
          ) : null}

          <Link
            className="hh-btn h-14 w-full bg-brand px-7 text-base text-white shadow-cta hover:bg-brand-950 hover:shadow-lift sm:w-fit"
            href={`${locale === "ar" ? "" : "/en"}/contact`}
            data-gtm-event="contact_click"
            data-gtm-location="homepage_medical_card"
          >
            {locale === "ar" ? "اطلب الكارت الطبي الان" : "Request Your Medical Card"}
            <ArrowLeft className="hh-forward size-5" aria-hidden />
          </Link>
        </div>

        <div className="relative mx-auto w-full max-w-[480px] reveal">
          <div aria-hidden className="absolute inset-6 -z-10 rounded-[2rem] bg-brand/20 blur-2xl" />
          <div className="holographic-card w-full -rotate-3 shadow-lift transition-transform duration-500 ease-out-expo hover:rotate-0" />
        </div>
      </div>
    </section>
  );
}

export default Card;
