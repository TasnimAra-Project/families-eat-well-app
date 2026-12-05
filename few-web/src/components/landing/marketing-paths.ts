export const MARKETING_PATHS = new Set(["/", "/login", "/signup", "/about", "/sources", "/privacy", "/contact", "/recipes"]);

export function isMarketingPath(pathname: string) {
  return MARKETING_PATHS.has(pathname);
}