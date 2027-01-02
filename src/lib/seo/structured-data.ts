/**
 * Utility functions for generating Schema.org structured data (JSON-LD)
 * @see https://schema.org/
 */

interface OrganizationSchemaOptions {
  name: string;
  url: string;
  logo: string;
  description?: string;
  contactPoint?: {
    telephone?: string;
    email?: string;
    contactType?: string;
    availableLanguage?: string[];
  };
  address?: {
    streetAddress?: string;
    addressLocality?: string;
    addressRegion?: string;
    postalCode?: string;
    addressCountry?: string;
  };
  sameAs?: string[];
}

interface WebsiteSchemaOptions {
  name: string;
  url: string;
  description?: string;
  searchUrl?: string;
}

interface BreadcrumbItem {
  name: string;
  url: string;
}

interface ServiceSchemaOptions {
  name: string;
  description: string;
  provider: {
    name: string;
    url: string;
  };
  areaServed?: string;
  serviceType?: string;
}

/**
 * Creates Organization/LocalBusiness schema
 */
export function createOrganizationSchema(
  options: OrganizationSchemaOptions
): object {
  const schema: any = {
    "@context": "https://schema.org",
    "@type": ["MedicalOrganization", "LocalBusiness"],
    name: options.name,
    url: options.url,
    logo: options.logo,
    image: options.logo,
    priceRange: "$$",
    medicalSpecialty: "Physical Therapy",
    areaServed: {
      "@type": "Country",
      name: "Saudi Arabia",
    },
  };

  if (options.description) {
    schema.description = options.description;
  }

  if (options.contactPoint) {
    schema.contactPoint = {
      "@type": "ContactPoint",
      ...options.contactPoint,
    };
    if (options.contactPoint.telephone) {
      schema.telephone = options.contactPoint.telephone;
    }
  }

  if (options.address) {
    schema.address = {
      "@type": "PostalAddress",
      ...options.address,
    };
  }

  if (options.sameAs && options.sameAs.length > 0) {
    schema.sameAs = options.sameAs;
  }

  return schema;
}

/**
 * Creates WebSite schema with search functionality
 */
export function createWebsiteSchema(options: WebsiteSchemaOptions): object {
  const schema: any = {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: options.name,
    url: options.url,
  };

  if (options.description) {
    schema.description = options.description;
  }

  if (options.searchUrl) {
    schema.potentialAction = {
      "@type": "SearchAction",
      target: {
        "@type": "EntryPoint",
        urlTemplate: `${options.searchUrl}?q={search_term_string}`,
      },
      "query-input": "required name=search_term_string",
    };
  }

  return schema;
}

/**
 * Creates BreadcrumbList schema
 */
export function createBreadcrumbSchema(items: BreadcrumbItem[]): object {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.name,
      item: item.url,
    })),
  };
}

/**
 * Creates Service schema
 */
export function createServiceSchema(options: ServiceSchemaOptions): object {
  const schema: any = {
    "@context": "https://schema.org",
    "@type": "Service",
    name: options.name,
    description: options.description,
    provider: {
      "@type": "Organization",
      ...options.provider,
    },
  };

  if (options.areaServed) {
    schema.areaServed = options.areaServed;
  }

  if (options.serviceType) {
    schema.serviceType = options.serviceType;
  }

  return schema;
}

/**
 * Helper function to render JSON-LD script tag
 */
export function renderJsonLd(data: object): string {
  return JSON.stringify(data);
}

/**
 * Default organization data for Home Healers
 */
export const defaultOrganizationData: OrganizationSchemaOptions = {
  name: "Home Healers",
  url: "https://home-healers.com",
  logo: "https://home-healers.com/assets/images/logo.svg",
  description:
    "Home Healers — in-home physiotherapy and medical rehabilitation services across Saudi Arabia",
  contactPoint: {
    contactType: "customer service",
    email: "customer.service@home-healers.com",
    availableLanguage: ["Arabic", "English"],
  },
  address: {
    addressLocality: "Riyadh",
    addressCountry: "SA",
  },
  sameAs: [],
};

export function createArticleSchema(options: {
  headline: string;
  description?: string;
  image?: string;
  datePublished?: string;
  dateModified?: string;
  url: string;
  inLanguage?: string;
}): object {
  const schema: Record<string, unknown> = {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    "@id": `${options.url}#article`,
    headline: options.headline,
    mainEntityOfPage: {
      "@type": "WebPage",
      "@id": options.url,
    },
    url: options.url,
    author: {
      "@type": "Organization",
      name: "Home Healers",
      url: defaultOrganizationData.url,
    },
    publisher: {
      "@type": "Organization",
      name: "Home Healers",
      url: defaultOrganizationData.url,
      logo: {
        "@type": "ImageObject",
        url: defaultOrganizationData.logo,
      },
    },
  };

  if (options.description) schema.description = options.description;
  if (options.image) {
    schema.image = [options.image];
  }
  if (options.datePublished) schema.datePublished = options.datePublished;
  if (options.dateModified) schema.dateModified = options.dateModified;
  if (options.inLanguage) schema.inLanguage = options.inLanguage;
  schema.isPartOf = {
    "@type": "WebSite",
    name: "Home Healers",
    url: defaultOrganizationData.url,
  };

  return schema;
}

export function createCollectionPageSchema(options: {
  name: string;
  url: string;
  description?: string;
}): object {
  const schema: Record<string, unknown> = {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name: options.name,
    url: options.url,
    isPartOf: {
      "@type": "WebSite",
      name: "Home Healers",
      url: defaultOrganizationData.url,
    },
  };
  if (options.description) schema.description = options.description;
  return schema;
}

export function createWebPageSchema(
  type: "AboutPage" | "ContactPage",
  options: { name: string; url: string; description?: string },
): object {
  const schema: Record<string, unknown> = {
    "@context": "https://schema.org",
    "@type": type,
    name: options.name,
    url: options.url,
    isPartOf: {
      "@type": "WebSite",
      name: "Home Healers",
      url: defaultOrganizationData.url,
    },
  };
  if (options.description) schema.description = options.description;
  return schema;
}

export function createFaqPageSchema(
  items: Array<{ question: string; answer: string }>,
): object | null {
  const valid = items.filter((item) => item.question && item.answer);
  if (!valid.length) return null;

  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: valid.map((item) => ({
      "@type": "Question",
      name: item.question,
      acceptedAnswer: {
        "@type": "Answer",
        text: item.answer.replace(/<[^>]+>/g, "").trim(),
      },
    })),
  };
}
