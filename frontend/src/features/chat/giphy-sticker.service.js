// GIPHY Sticker requests are made directly from the browser as required by
// GIPHY's API terms. Picker requests are not proxied, cached or rewritten,
// and search/trending results are never persisted.
const GIPHY_STICKER_TRENDING_URL =
  "https://api.giphy.com/v1/stickers/trending";
const GIPHY_STICKER_SEARCH_URL =
  "https://api.giphy.com/v1/stickers/search";

const RESULT_LIMIT = 24;
const MAX_QUERY_LENGTH = 100;
const DEFAULT_RATING = "g";
const DEFAULT_LANG = "en";

// Fixed-size renditions from the actual GIPHY sticker response. Each
// rendition exposes its animated WEBP URL through the `webp` field.
const FIXED_WEBP_RENDITIONS = [
  "fixed_height",
  "fixed_width",
  "fixed_height_small",
  "fixed_width_small",
  "fixed_height_downsampled",
  "fixed_width_downsampled"
];

const createStickerError = (message, code) => {
  const error = new Error(message);
  error.code = code;
  return error;
};

const getApiKey = () => {
  const apiKey = process.env.NEXT_PUBLIC_GIPHY_API_KEY;

  if (typeof apiKey !== "string" || !apiKey.trim()) {
    throw createStickerError(
      "GIPHY stickers are not configured yet. Add NEXT_PUBLIC_GIPHY_API_KEY to the frontend environment.",
      "missing_api_key"
    );
  }

  return apiKey.trim();
};

const isNonEmptyString = (value) =>
  typeof value === "string" && value.trim().length > 0;

const mapSticker = (item) => {
  const images = item?.images;

  if (!images || typeof images !== "object") return null;

  const original = images.original;
  let originalUrl = "";

  if (isNonEmptyString(original?.webp)) {
    originalUrl = original.webp;
  } else if (
    isNonEmptyString(original?.url) &&
    /\.webp(?:$|[?#])/i.test(original.url)
  ) {
    originalUrl = original.url;
  }

  let previewUrl = "";
  let width = null;
  let height = null;

  // `preview_webp` is an object whose URL lives in `url`.
  const previewWebp = images.preview_webp;

  if (isNonEmptyString(previewWebp?.url)) {
    previewUrl = previewWebp.url;
    width = Number(previewWebp.width) || null;
    height = Number(previewWebp.height) || null;
  } else {
    // Otherwise use the first available fixed-size WEBP rendition.
    for (const renditionKey of FIXED_WEBP_RENDITIONS) {
      const rendition = images[renditionKey];

      if (isNonEmptyString(rendition?.webp)) {
        previewUrl = rendition.webp;
        width = Number(rendition.width) || null;
        height = Number(rendition.height) || null;
        break;
      }
    }
  }

  const stickerUrl = originalUrl || previewUrl;

  if (!stickerUrl) return null;

  if (!previewUrl) {
    previewUrl = stickerUrl;
  }

  if (!width || !height) {
    width = Number(original?.width) || width;
    height = Number(original?.height) || height;
  }

  return {
    id: isNonEmptyString(item?.id) ? item.id : stickerUrl,
    title: isNonEmptyString(item?.title) ? item.title : "GIPHY sticker",
    // Only the original WEBP URL is sent and persisted; previewUrl is
    // used for picker thumbnails and is never saved to message records.
    url: stickerUrl,
    previewUrl,
    width,
    height
  };
};

const requestStickers = async (baseUrl, extraParams = {}) => {
  const apiKey = getApiKey();

  const params = new URLSearchParams({
    api_key: apiKey,
    limit: String(RESULT_LIMIT),
    rating: DEFAULT_RATING,
    lang: DEFAULT_LANG,
    ...extraParams
  });

  let response;

  try {
    response = await fetch(`${baseUrl}?${params.toString()}`, {
      method: "GET",
      headers: { Accept: "application/json" },
      cache: "no-store"
    });
  } catch {
    throw createStickerError(
      "Unable to reach GIPHY. Check your connection and try again.",
      "network_error"
    );
  }

  if (response.status === 401 || response.status === 403) {
    throw createStickerError(
      "GIPHY rejected the API key. Check the GIPHY sticker configuration.",
      "invalid_api_key"
    );
  }

  if (response.status === 429) {
    throw createStickerError(
      "GIPHY rate limit reached. Please wait a moment and try again.",
      "rate_limited"
    );
  }

  if (!response.ok) {
    throw createStickerError(
      "GIPHY stickers are temporarily unavailable. Please try again.",
      "provider_error"
    );
  }

  let payload;

  try {
    payload = await response.json();
  } catch {
    throw createStickerError(
      "GIPHY returned an unexpected response. Please try again.",
      "invalid_response"
    );
  }

  const results = Array.isArray(payload?.data) ? payload.data : [];

  // Preserve the provider's ordering and only skip entries that have no
  // usable WEBP rendition at all.
  return results.map(mapSticker).filter(Boolean);
};

export const getTrendingStickers = () =>
  requestStickers(GIPHY_STICKER_TRENDING_URL);

export const searchStickers = async (query) => {
  if (!isNonEmptyString(query)) {
    throw createStickerError(
      "Enter a search term to find GIPHY stickers.",
      "invalid_query"
    );
  }

  const normalizedQuery = query.trim();

  if (normalizedQuery.length > MAX_QUERY_LENGTH) {
    throw createStickerError(
      "Search term is too long. Please use a shorter search.",
      "invalid_query"
    );
  }

  return requestStickers(GIPHY_STICKER_SEARCH_URL, {
    q: normalizedQuery
  });
};

export const getStickerErrorMessage = (error) =>
  error?.message ||
  "Unable to load GIPHY stickers. Please try again.";
