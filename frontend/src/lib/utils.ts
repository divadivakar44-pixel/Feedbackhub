export function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' });
}

export function publicFormUrl(slug: string): string {
  return `${window.location.origin}/f/${slug}`;
}
