const WILDLIFE_TERMS = [
  "animal", "wildlife", "nature", "lion", "tiger", "elephant", "eagle", "wolf",
  "dolphin", "whale", "shark", "cheetah", "gorilla", "panda", "penguin",
  "crocodile", "leopard", "orca", "falcon", "bear", "fox", "lynx", "jungle",
  "forest", "ocean", "reptile", "bird", "marine", "safari", "savanna", "arctic",
  "mountain", "desert", "rainforest", "conservation", "habitat", "species",
  "snake", "lizard", "parrot", "owl", "butterfly", "bee", "frog", "coral",
  "rhino", "hippo", "giraffe", "zebra", "buffalo", "deer", "rabbit", "squirrel",
  "turtle", "fish", "crab", "jellyfish", "migration", "ecosystem", "biodiversity",
  "endangered", "predator", "prey", "carnivore", "herbivore", "mammal",
  "amphibian", "insect", "moss", "fern", "cactus", "swamp", "wetland",
  "national park", "zoo", "sanctuary", "reserve", "savannah", "tundra", "taiga",
  "meadow", "tree", "plant", "botanical",
];

const EXPLICIT_TERMS = [
  "porn", "pornography", "nude", "nudity", "nsfw", "erotic", "sex", "sexy",
  "sexual", "onlyfans", "horny", "striptease", "explicit content",
];

const COPYRIGHT_TERMS = [
  "instagram", "instareel", "youtube", "tiktok", "natgeo", "national geographic",
  "discovery channel", "bbc earth", "watermark", "screen recording", "screenrecord",
  "snaptik", "saveinsta", "copyright infringement", "property of", "all rights reserved",
];

const THUMBNAIL_MIME_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/avif",
]);

function termRegex(term) {
  const escaped = term.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return new RegExp(`(^|[^a-z0-9])${escaped}([^a-z0-9]|$)`, "i");
}

function containsAny(text, terms) {
  return terms.some((term) => termRegex(term).test(text));
}

export function validateReelAssetName(filename = "") {
  const name = String(filename).toLowerCase();
  const errors = [];
  if (containsAny(name, EXPLICIT_TERMS)) errors.push("The filename contains prohibited wording.");
  if (containsAny(name, COPYRIGHT_TERMS)) errors.push("The filename suggests third-party or watermarked media.");
  return { ok: errors.length === 0, errors };
}

export function validateReelMetadata({ title = "", description = "", hashtags = "", category = "", location = "" } = {}) {
  const errors = [];
  const normalizedTitle = String(title).trim();
  const normalizedDescription = String(description).trim();
  const normalizedHashtags = String(hashtags).trim();
  const normalizedCategory = String(category).trim();
  const normalizedLocation = String(location).trim();
  const allText = `${normalizedTitle} ${normalizedDescription} ${normalizedHashtags}`.toLowerCase();

  if (!normalizedTitle) errors.push("A title is required.");
  if (normalizedTitle.length > 100) errors.push("Titles must be 100 characters or fewer.");
  if (normalizedDescription.length > 500) errors.push("Descriptions must be 500 characters or fewer.");
  if (normalizedHashtags.length > 260) errors.push("Hashtags must be 260 characters or fewer.");
  if (normalizedLocation.length > 100) errors.push("Locations must be 100 characters or fewer.");

  if (containsAny(allText, EXPLICIT_TERMS)) {
    errors.push("Explicit or sexual wording is not allowed.");
  }
  if (containsAny(allText, COPYRIGHT_TERMS)) {
    errors.push("Remove third-party platform names, watermark references, and copyright claims.");
  }
  if (!containsAny(allText, WILDLIFE_TERMS)) {
    errors.push("Add a wildlife, nature, species, or habitat term to the title, description, or hashtags.");
  }
  if (!normalizedCategory) errors.push("Choose a content category.");

  return { ok: errors.length === 0, errors };
}

export function validateThumbnailFile(file) {
  if (!file) return { ok: true, errors: [] };

  const errors = [];
  if (!THUMBNAIL_MIME_TYPES.has(file.type)) {
    errors.push("Thumbnail must be a JPEG, PNG, WebP, or AVIF image.");
  }
  if (!Number.isFinite(file.size) || file.size <= 0 || file.size > 10 * 1024 * 1024) {
    errors.push("Thumbnail must be between 1 byte and 10 MB.");
  }

  errors.push(...validateReelAssetName(file.name).errors.map((message) => `Thumbnail ${message.toLowerCase()}`));

  return { ok: errors.length === 0, errors };
}

export async function validateThumbnailDimensions(file) {
  const fileValidation = validateThumbnailFile(file);
  if (!fileValidation.ok || !file || typeof createImageBitmap !== "function") {
    return fileValidation;
  }

  let bitmap;
  try {
    bitmap = await createImageBitmap(file);
    if (bitmap.width < 320 || bitmap.height < 320) {
      return { ok: false, errors: ["Thumbnail must be at least 320 × 320 pixels."] };
    }
    if (bitmap.width > 8192 || bitmap.height > 8192) {
      return { ok: false, errors: ["Thumbnail dimensions must not exceed 8192 × 8192 pixels."] };
    }
    return { ok: true, errors: [] };
  } catch {
    return { ok: false, errors: ["The thumbnail image could not be read. Choose a valid image file."] };
  } finally {
    bitmap?.close?.();
  }
}