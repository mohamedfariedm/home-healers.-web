import { toSecureMediaUrl } from "@/lib/image-url";
import { getDoctorCityName } from "@/lib/doctor-city";
import { getActiveServices, getBlogSlug, getServiceSlug } from "@/lib/slugs";

const TEXT_PREVIEW = 360;

function previewText(value: unknown, limit = TEXT_PREVIEW): string {
  if (typeof value !== "string") return "";
  const plain = value.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();
  return plain.length > limit ? `${plain.slice(0, limit)}…` : plain;
}

type SlimImage = { original: string; thumbnail: string; lang?: string };

function slimImageItem(item: any): SlimImage | null {
  if (!item) return null;
  if (typeof item === "string") {
    const src = toSecureMediaUrl(item);
    return src ? { original: src, thumbnail: src } : null;
  }
  const original = toSecureMediaUrl(
    item.original || item.converted || item.url || item.thumbnail || "",
  );
  const thumbnail = toSecureMediaUrl(
    item.thumbnail || item.converted || item.original || item.url || "",
  );
  if (!original) return null;
  const lang = item.lang === "ar" || item.lang === "en" ? item.lang : undefined;
  return { original, thumbnail: thumbnail || original, ...(lang ? { lang } : {}) };
}

/**
 * Keep one image per language (`ar` / `en`) with its `lang` tag, so
 * `getLocalizedImageUrl` can still pick the right one on the client.
 * The first item stays first, so callers that read `[0]` still get it.
 */
function slimImage(image: unknown): SlimImage[] {
  if (!image) return [];
  const list = Array.isArray(image) ? image : [image];
  const out: SlimImage[] = [];
  const seen = new Set<string>();
  for (const item of list) {
    const slim = slimImageItem(item);
    if (!slim) continue;
    const key = slim.lang ?? "default";
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(slim);
    if (out.length >= 3) break;
  }
  return out;
}

/** Footer + floating contact only need business/social links, not full SEO/banners. */
export function slimSettingsForChrome(settings: unknown) {
  const setting = (settings as { data?: Array<{ setting?: Record<string, unknown> }> })
    ?.data?.[0]?.setting;
  if (!setting) return null;
  return {
    data: [
      {
        setting: {
          social: setting.social,
          ios_link: setting.ios_link,
          android_link: setting.android_link,
          business_info: setting.business_info,
        },
      },
    ],
  };
}

export function slimCategoryCard(category: any) {
  if (!category) return category;
  const services = getActiveServices(category.services);
  return {
    id: category.id,
    name: category.name,
    slug: category.slug,
    icon: slimImage(category.icon),
    image: slimImage(category.image),
    services: services.map((service: { id?: number; active?: unknown }) => ({
      id: service.id,
      active: service.active ?? 1,
    })),
  };
}

export function slimHomeSection(section: any, maxPosts = 8) {
  if (!section) return section;
  return {
    id: section.id,
    title: section.title,
    Posts: (section.Posts || []).slice(0, maxPosts).map((post: any) => ({
      id: post.id,
      title: post.title,
      description: post.description,
      attachment: Array.isArray(post.attachment)
        ? post.attachment.slice(0, 8).flatMap((item: unknown) => slimImage(item))
        : slimImage(post.attachment),
    })),
  };
}

/** True when the blog date is today or earlier (unparsable dates are kept). */
export function isPublishedBlog(blog: any, now: Date = new Date()) {
  if (!blog?.date) return true;
  const time = new Date(blog.date).getTime();
  if (Number.isNaN(time)) return true;
  const endOfToday = new Date(now);
  endOfToday.setHours(23, 59, 59, 999);
  return time <= endOfToday.getTime();
}

export function filterPublishedBlogs<T>(blogs: T[] | undefined | null): T[] {
  return (blogs ?? []).filter((blog) => isPublishedBlog(blog));
}

export function slimBlogForHome(blog: any) {
  const category = blog?.category;
  return {
    id: blog.id,
    name: blog.name,
    slug: blog.slug,
    date: blog.date,
    description: previewText(blog.description, 160),
    image: slimImage(blog.image),
    show_in_home_page: blog.show_in_home_page,
    redirect_url: blog.redirect_url ?? null,
    category_id: blog.category_id ?? category?.id,
    category: category
      ? { id: category.id, slug: category.slug, name: category.name }
      : undefined,
    active: blog.active,
  };
}

function relatedBlogMatches(catalogItem: any, relatedItem: any, locale: string) {
  if (catalogItem?.id != null && relatedItem?.id != null) {
    return Number(catalogItem.id) === Number(relatedItem.id);
  }
  return (
    getBlogSlug(catalogItem, locale) === getBlogSlug(relatedItem, locale) ||
    getBlogSlug(catalogItem, "en") === getBlogSlug(relatedItem, "en") ||
    getBlogSlug(catalogItem, "ar") === getBlogSlug(relatedItem, "ar")
  );
}

/** Detail `related_blogs` often has slug/name/date only — copy images from the blogs list. */
export function hydrateRelatedBlogs(
  related: unknown,
  catalog: any[],
  locale: string,
) {
  const list = Array.isArray(related) ? related : [];
  return list.map((item) => {
    const match = catalog.find((blog) => relatedBlogMatches(blog, item, locale));
    return slimBlogForHome({
      ...item,
      id: item?.id ?? match?.id,
      image: item?.image || match?.image,
      redirect_url: item?.redirect_url ?? match?.redirect_url ?? null,
      category: item?.category ?? match?.category,
      category_id: item?.category_id ?? match?.category_id,
    });
  });
}

function blogCategoryId(blog: any): number | undefined {
  const id = blog?.category?.id ?? blog?.category_id;
  return id == null || id === "" ? undefined : Number(id);
}

/** Keep editor picks, then fill from the same category when fewer than three exist. */
export function fillRelatedBlogs(
  current: any,
  related: unknown,
  catalog: any[],
  locale: string,
  minimum = 3,
) {
  const selected = hydrateRelatedBlogs(related, catalog, locale).filter((item) =>
    getBlogSlug(item, locale),
  );
  const categoryId = blogCategoryId(current);
  if (selected.length >= minimum || categoryId == null) return selected;

  const used = new Set<number>();
  if (current?.id != null) used.add(Number(current.id));
  for (const item of selected) {
    if (item?.id != null) used.add(Number(item.id));
  }

  const extras = filterPublishedBlogs(catalog).filter((blog) => {
    if (blog?.id != null && used.has(Number(blog.id))) return false;
    if (!getBlogSlug(blog, locale)) return false;
    return blogCategoryId(blog) === categoryId;
  });

  return [...selected, ...extras].slice(0, Math.max(minimum, selected.length));
}

export function slimServiceForList(
  service: any,
  options?: { includeFullDescription?: boolean },
) {
  if (!service) return service;
  return {
    id: service.id,
    name: service.name,
    slug: service.slug,
    active: service.active,
    image: slimImage(service.image),
    icon: slimImage(service.icon),
    description: options?.includeFullDescription
      ? service.description
      : previewText(service.description, 160),
    category: service.category
      ? {
          id: service.category.id,
          slug: service.category.slug,
          name: service.category.name,
        }
      : null,
  };
}

export function slimCategoryForDetail(category: any) {
  if (!category) return category;
  return {
    id: category.id,
    name: category.name,
    slug: category.slug,
    description: category.description,
    image: slimImage(category.image),
    icon: slimImage(category.icon),
    active: category.active,
    services: getActiveServices(category.services).map((service) =>
      slimServiceForList(service),
    ),
  };
}

export function slimCategoryForServicePage(
  category: any,
  activeServiceSlug: string,
  locale: string,
) {
  if (!category) return category;
  return {
    id: category.id,
    name: category.name,
    slug: category.slug,
    image: slimImage(category.image),
    icon: slimImage(category.icon),
    active: category.active,
    services: getActiveServices(category.services).map((service: any) =>
      slimServiceForList(service, {
        includeFullDescription:
          getServiceSlug(service, locale) === activeServiceSlug,
      }),
    ),
  };
}

export function slimSettingsForContact(settings: unknown) {
  const setting = (settings as { data?: Array<{ setting?: Record<string, unknown> }> })
    ?.data?.[0]?.setting;
  if (!setting) return null;
  return {
    data: [
      {
        setting: {
          business_info: setting.business_info,
        },
      },
    ],
  };
}

export function slimClientReview(review: any) {
  return {
    id: review.id,
    name: review.name,
    text: previewText(review.text, 280),
    image: slimImage(review.image),
    position: review.position,
    rate: review.rate,
    title: review.title,
  };
}

export function slimReservationReview(review: any) {
  return {
    id: review.id,
    doctor_rate: review.doctor_rate,
    doctor_comment: previewText(review.doctor_comment, 220),
    reservation_rate: review.reservation_rate,
    reservation_comment: previewText(review.reservation_comment, 220),
    client: review.client ? { id: review.client.id, name: review.client.name } : null,
    doctor: review.doctor ? { id: review.doctor.id, name: review.doctor.name } : null,
  };
}

export function slimOfferCard(offer: any) {
  if (!offer) return offer;
  return {
    id: offer.id,
    slug: offer.slug,
    name: offer.name,
    short_description: offer.short_description,
    image: slimImage(offer.image || offer.cover_image),
    cover_image: slimImage(offer.cover_image || offer.image),
    price: offer.price,
    old_price: offer.old_price,
    discount_percentage: offer.discount_percentage,
    savings_amount: offer.savings_amount,
    currency: offer.currency,
    sessions_count: offer.sessions_count,
    ends_at: offer.ends_at,
    starts_at: offer.starts_at,
    display_rating: offer.display_rating,
    display_reviews_count: offer.display_reviews_count,
    booked_count: offer.booked_count,
    is_featured: offer.is_featured,
    is_best_seller: offer.is_best_seller,
    is_most_popular: offer.is_most_popular,
    is_new: offer.is_new,
    is_active: offer.is_active,
    type: offer.type,
  };
}

export function slimDoctorCard(doctor: any) {
  if (!doctor) return doctor;
  return {
    id: doctor.id,
    name: doctor.name,
    doctor_role: doctor.doctor_role,
    session_price: doctor.session_price,
    rate: doctor.rate,
    experience: doctor.experience,
    specialized_in: doctor.specialized_in,
    specialist: doctor.specialist,
    degree: doctor.degree,
    languages_spoken: doctor.languages_spoken,
    department: doctor.department,
    classification: doctor.classification,
    medical_school: doctor.medical_school,
    awards: doctor.awards,
    certification: doctor.certification,
    gender: doctor.gender,
    city: doctor.city,
    image: slimImage(doctor.image),
    offers: [],
    addresses: [],
  };
}

/**
 * About-page doctor carousel/modal payload: only the fields the card + modal
 * actually render. Image is reduced to a single `original` URL and the city to a
 * locale-resolved name, so nothing else crosses the RSC boundary.
 */
export function slimDoctorForAbout(doctor: any, locale: string = "ar") {
  if (!doctor) return doctor;
  const image = slimImage(doctor.image)[0]?.original;
  const cityName = getDoctorCityName(doctor, locale);
  const slim: Record<string, unknown> = {
    id: doctor.id,
    name: doctor.name,
    session_price: doctor.session_price,
    rate: doctor.rate,
    experience: doctor.experience,
    specialist: doctor.specialist,
    department: doctor.department,
    specialized_in: doctor.specialized_in,
    degree: doctor.degree,
    languages_spoken: doctor.languages_spoken,
    medical_school: doctor.medical_school,
    awards: doctor.awards,
    gender: doctor.gender,
    city: cityName ? { id: 0, name: cityName } : null,
    image: image ? [{ original: image }] : [],
  };
  for (const key of Object.keys(slim)) {
    if (slim[key] === undefined || slim[key] === null || slim[key] === "") {
      delete slim[key];
    }
  }
  return slim;
}

export function slimBanner(banner: any) {
  if (!banner) return banner;
  return {
    id: banner.id,
    page: banner.page,
    type: banner.type,
    attachment: {
      original: toSecureMediaUrl(
        banner.attachment?.original || banner.attachment?.thumbnail || "",
      ),
      thumbnail: toSecureMediaUrl(
        banner.attachment?.thumbnail || banner.attachment?.original || "",
      ),
    },
  };
}

/** Booking flow doctors — drop CMS essays / attachments that were ~1.8MB RSC. */
export function slimBookingDoctor(doctor: any) {
  if (!doctor) return doctor;
  const city =
    doctor.city == null
      ? null
      : typeof doctor.city === "object"
        ? {
            id: doctor.city.id,
            name: doctor.city.name,
            name_ar: doctor.city.name_ar,
            name_en: doctor.city.name_en,
          }
        : doctor.city;
  return {
    id: doctor.id,
    name: doctor.name,
    doctor_role: doctor.doctor_role,
    specialist: doctor.specialist,
    department: doctor.department,
    specialized_in:
      typeof doctor.specialized_in === "string"
        ? doctor.specialized_in.slice(0, 120)
        : doctor.specialized_in,
    degree: doctor.degree,
    languages_spoken: doctor.languages_spoken,
    experience: doctor.experience,
    session_price: doctor.session_price,
    rate: doctor.rate,
    gender: doctor.gender,
    city,
    image: slimImage(doctor.image),
    // Keep ids only so specialty filters (doctorMatchesCategoryId) still work.
    categories: Array.isArray(doctor.categories)
      ? doctor.categories
          .map((category: { id?: number }) =>
            category?.id != null ? { id: category.id } : null,
          )
          .filter(Boolean)
      : [],
    services: Array.isArray(doctor.services)
      ? doctor.services
          .map((service: { category_id?: number }) =>
            service?.category_id != null
              ? { category_id: service.category_id }
              : null,
          )
          .filter(Boolean)
      : [],
  };
}

export function slimBookingCategory(category: any) {
  if (!category) return category;
  return {
    id: category.id,
    name: category.name,
    slug: category.slug,
    active: category.active,
    image: slimImage(category.image),
    services: getActiveServices(category.services).map((service: any) => ({
      id: service.id,
      name: service.name,
      slug: service.slug,
      active: service.active,
      icon: slimImage(service.icon),
      image: slimImage(service.image),
    })),
  };
}

export function slimBookingPackage(pkg: any) {
  if (!pkg) return pkg;
  return {
    id: pkg.id,
    name: pkg.name,
    slug: pkg.slug,
    type: pkg.type,
    price: pkg.price,
    old_price: pkg.old_price,
    sessions_count: pkg.sessions_count,
    image: slimImage(pkg.image || pkg.cover_image),
    categories: Array.isArray(pkg.categories)
      ? pkg.categories.map((c: any) => ({ id: c.id, name: c.name, slug: c.slug }))
      : pkg.categories,
    services: Array.isArray(pkg.services)
      ? pkg.services.map((s: any) => ({ id: s.id, name: s.name, slug: s.slug }))
      : pkg.services,
  };
}

export function slimGeoList(items: any[] | undefined) {
  if (!Array.isArray(items)) return [];
  return items.map((item) => {
    const slim: Record<string, unknown> = {
      id: item.id,
      name: item.name,
      country_id: item.country_id,
      state_id: item.state_id,
      // Kept for client filters (e.g. location/patient modals require Published)
      status: item.status,
    };
    // Countries nest their cities. The flat /cities list has no country_id,
    // so dropping this array leaves the country dropdown with no cities.
    if (Array.isArray(item.cities)) {
      slim.cities = item.cities.map((city: any) => ({
        id: city.id,
        name: city.name,
        code: city.code,
        status: city.status,
        country_id: city.country_id ?? item.id,
      }));
    }
    return slim;
  });
}
