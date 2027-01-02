export const BLOG_ITEMS_PER_PAGE = 9;

/** Parse a 1-based blog listing page number from search params. */
export function parseBlogPage(value: string | string[] | undefined): number {
  const raw = Array.isArray(value) ? value[0] : value;
  const page = Number(raw || 1);
  return Number.isFinite(page) && page >= 1 ? Math.floor(page) : 1;
}

export function blogTotalPages(articleCount: number, perPage = BLOG_ITEMS_PER_PAGE): number {
  return Math.max(1, Math.ceil(Math.max(0, articleCount) / perPage));
}

export function paginateBlogArticles<T>(
  articles: T[],
  page: number,
  perPage = BLOG_ITEMS_PER_PAGE,
): { pageArticles: T[]; totalPages: number; startIndex: number } {
  const totalPages = blogTotalPages(articles.length, perPage);
  const safePage = Math.min(Math.max(1, page), totalPages);
  const startIndex = (safePage - 1) * perPage;
  return {
    pageArticles: articles.slice(startIndex, startIndex + perPage),
    totalPages,
    startIndex,
  };
}

export function isBlogPageOutOfRange(articleCount: number, page: number, perPage = BLOG_ITEMS_PER_PAGE): boolean {
  return articleCount > 0 && page > blogTotalPages(articleCount, perPage);
}
