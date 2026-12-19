import { AppError } from "../../utils/app-error.js";

const GIPHY_SEARCH_URL = "https://api.giphy.com/v1/gifs/search";
const MAX_QUERY_LENGTH = 100;
const RESULT_LIMIT = 20;

// Only Giphy CDN hosts may be returned, so the client can never be
// tricked into sending a message with an arbitrary media URL.
const isAllowedGifHost = (url) => {
  try {
    const parsed = new URL(url);

    if (parsed.protocol !== "https:") return false;

    const host = parsed.hostname.toLowerCase();

    return (
      host === "giphy.com" || host.endsWith(".giphy.com")
    );
  } catch {
    return false;
  }
};

const mapGif = (item) => {
  const images = item?.images || {};

  const url =
    images.fixed_height?.url || images.downsized?.url || null;

  if (!url || !isAllowedGifHost(url)) return null;

  const previewUrl =
    images.fixed_height_small?.url ||
    images.downsized_small?.url ||
    url;

  return {
    id: typeof item.id === "string" ? item.id : "",
    title:
      typeof item.title === "string"
        ? item.title.slice(0, 100)
        : "",
    url,
    previewUrl: isAllowedGifHost(previewUrl) ? previewUrl : url,
    width: images.fixed_height?.width || null,
    height: images.fixed_height?.height || null
  };
};

export const searchGifs = async (query) => {
  const apiKey = process.env.GIPHY_API_KEY;

  if (!apiKey) {
    throw new AppError(
      503,
      "GIF search is not configured on this server"
    );
  }

  if (typeof query !== "string" || !query.trim()) {
    throw new AppError(400, "Search query is required");
  }

  const normalizedQuery = query.trim();

  if (normalizedQuery.length > MAX_QUERY_LENGTH) {
    throw new AppError(400, "Search query is too long");
  }

  const params = new URLSearchParams({
    api_key: apiKey,
    q: normalizedQuery,
    limit: String(RESULT_LIMIT),
    rating: "g",
    lang: "en"
  });

  let response;

  try {
    response = await fetch(`${GIPHY_SEARCH_URL}?${params}`);
  } catch {
    throw new AppError(502, "Unable to reach the GIF provider");
  }

  if (!response.ok) {
    throw new AppError(502, "GIF provider request failed");
  }

  const payload = await response.json();
  const results = Array.isArray(payload?.data) ? payload.data : [];

  return results
    .map(mapGif)
    .filter((gif) => Boolean(gif?.url));
};
