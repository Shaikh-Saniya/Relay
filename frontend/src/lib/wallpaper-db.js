const DB_NAME = "exchango-wallpapers";
const DB_VERSION = 1;
const STORE_NAME = "images";

let dbPromise = null;

const openDatabase = () => {
  if (typeof window === "undefined" || typeof indexedDB === "undefined") {
    return Promise.reject(new Error("IndexedDB is not available"));
  }

  if (!dbPromise) {
    dbPromise = new Promise((resolve, reject) => {
      const request = indexedDB.open(DB_NAME, DB_VERSION);

      request.onupgradeneeded = () => {
        const db = request.result;

        if (!db.objectStoreNames.contains(STORE_NAME)) {
          db.createObjectStore(STORE_NAME, { keyPath: "id" });
        }
      };

      request.onsuccess = () => resolve(request.result);
      request.onerror = () =>
        reject(request.error || new Error("Unable to open wallpaper storage"));

      request.onblocked = () =>
        reject(new Error("Wallpaper storage is blocked by another tab"));
    }).catch((error) => {
      dbPromise = null;
      throw error;
    });
  }

  return dbPromise;
};

const runStoreRequest = async (mode, executor) => {
  const db = await openDatabase();

  return new Promise((resolve, reject) => {
    const transaction = db.transaction(STORE_NAME, mode);
    const store = transaction.objectStore(STORE_NAME);
    const request = executor(store);

    request.onsuccess = () => resolve(request.result);
    request.onerror = () =>
      reject(request.error || new Error("Wallpaper storage request failed"));

    transaction.onabort = () =>
      reject(transaction.error || new Error("Wallpaper storage aborted"));
  });
};

const createImageId = () => {
  if (
    typeof crypto !== "undefined" &&
    typeof crypto.randomUUID === "function"
  ) {
    return `wp-${crypto.randomUUID()}`;
  }

  return `wp-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
};

export const saveWallpaperImage = async (file) => {
  if (!(file instanceof Blob)) {
    throw new Error("Invalid image file");
  }

  const record = {
    id: createImageId(),
    blob: file,
    name: file.name || "Wallpaper image",
    mimeType: file.type || "image/jpeg",
    size: file.size || 0,
    createdAt: Date.now()
  };

  await runStoreRequest("readwrite", (store) => store.put(record));

  return record;
};

export const getWallpaperImage = async (imageId) => {
  if (!imageId) return null;

  try {
    return (await runStoreRequest("readonly", (store) => store.get(imageId))) || null;
  } catch {
    return null;
  }
};

export const getWallpaperImageUrl = async (imageId) => {
  const record = await getWallpaperImage(imageId);

  if (!record?.blob) return null;

  return URL.createObjectURL(record.blob);
};

export const deleteWallpaperImage = async (imageId) => {
  if (!imageId) return;

  try {
    await runStoreRequest("readwrite", (store) => store.delete(imageId));
  } catch {
    // Best-effort cleanup only.
  }
};
