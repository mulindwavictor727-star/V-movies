/* Genre name to URL slug. Must match the slugify rule inlined in
 * categories.html and implemented in scripts/generate-seo.mjs:
 * lowercase, every run of non alphanumeric characters becomes a single
 * hyphen, and no leading or trailing hyphen remains. */

/**
 * Converts a catalogue genre name into its URL slug form.
 * @param {string} name - Genre display name from the catalogue.
 * @returns {string} The slug, or an empty string when no alphanumeric character remains.
 */
export function genreSlug(name) {
  return String(name)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}
