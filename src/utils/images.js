// Screenshots in public/ have a 640px copy in a sibling thumbs/ folder, made by
// `npm run images`. Use it wherever an image is shown small (cards, previews,
// the gallery strip). Other images, such as remote URLs, are returned as they are.
export const thumbOf = (src) =>
  typeof src === 'string' && src.startsWith('/') && src.endsWith('.webp')
    ? src.replace(/\/([^/]+)$/, '/thumbs/$1')
    : src;
