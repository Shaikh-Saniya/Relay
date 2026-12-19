// Built-in sticker pack hosted on the project's Cloudinary account.
// Sticker messages store the Cloudinary URL; the backend validates
// that sticker URLs only come from cloudinary.com.

export const STICKER_PACKS = [
  {
    id: "exchango-fun",
    label: "Exchango Fun",
    stickers: [
      {
        id: "sun",
        label: "Sun",
        url: "https://res.cloudinary.com/fqsyzdkg/image/upload/v1797675185/exchango/stickers/sticker-pack-fun-sun.png"
      },
      {
        id: "star",
        label: "Star",
        url: "https://res.cloudinary.com/fqsyzdkg/image/upload/v1797675229/exchango/stickers/sticker-pack-fun-star.png"
      },
      {
        id: "heart",
        label: "Heart",
        url: "https://res.cloudinary.com/fqsyzdkg/image/upload/v1797675230/exchango/stickers/sticker-pack-fun-heart.png"
      },
      {
        id: "cloud",
        label: "Cloud",
        url: "https://res.cloudinary.com/fqsyzdkg/image/upload/v1797675231/exchango/stickers/sticker-pack-fun-cloud.png"
      },
      {
        id: "rocket",
        label: "Rocket",
        url: "https://res.cloudinary.com/fqsyzdkg/image/upload/v1797675231/exchango/stickers/sticker-pack-fun-rocket.png"
      },
      {
        id: "rainbow",
        label: "Rainbow",
        url: "https://res.cloudinary.com/fqsyzdkg/image/upload/v1797675232/exchango/stickers/sticker-pack-fun-rainbow.png"
      }
    ]
  }
];
