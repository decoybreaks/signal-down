import { site } from '@/site.config';

const basePath = process.env.NEXT_PUBLIC_BASE_PATH ?? '';

/** Prefix a local file in public/ with the base path. Full URLs pass through. */
export function asset(src: string): string {
  if (/^https?:\/\//.test(src)) {
    return src;
  }

  return `${basePath}${src.startsWith('/') ? src : `/${src}`}`;
}

/** Absolute URL for the feed and share links. site.url already includes any base path. */
export function absolute(pathOrUrl: string): string {
  if (/^https?:\/\//.test(pathOrUrl)) {
    return pathOrUrl;
  }

  return `${site.url}${pathOrUrl.startsWith('/') ? pathOrUrl : `/${pathOrUrl}`}`;
}
