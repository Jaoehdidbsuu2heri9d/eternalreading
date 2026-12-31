export const MANGA_SELECT = `
  id, slug, title, alt_title, synopsis, author, artist, cover_url, banner_url,
  status, type, age_rating, featured, views, updated_at,
  scan:scans ( id, name, slug ),
  manga_genres ( genres ( id, slug, name ) )
`;

const latestWork = "id, slug, title, cover_url, scan:scans ( name )";
export const LATEST_SELECT = `id, number, published_at, manga:manga ( ${latestWork} )` as const;
export const PUBLISHED_LATEST =
  `id, number, published_at, manga:manga!inner ( ${latestWork} )` as const;
export const CHAPTER_SELECT = "id, manga_id, number, title, published_at";
