const DEFAULT_FACES = ["wink", "shocked", "sweat", "dizzy", "hearts", "laugh", "tongue"];

/** The same face every time for the same seed (FNV-1a). */
function defaultPicture(seed: string) {
  let hash = 0x811c9dc5;
  for (let i = 0; i < seed.length; i++) hash = Math.imul(hash ^ seed.charCodeAt(i), 0x01000193);
  return `/avatars/${DEFAULT_FACES[(hash >>> 0) % DEFAULT_FACES.length]}.svg`;
}

/** The person's own picture, or else the face that goes with their id. */
export function profilePicture(image: string | null | undefined, seed: string): string {
  const source = image?.trim();
  return source && !/^(?:https?:\/\/[^/]+\/|\/)?(?:avatar\.svg|avatars\/avatar-(?:curly-lady|suited-man|turtleneck-lady)\.svg)(?:[?#].*)?$/i.test(source)
    ? source
    : defaultPicture(seed);
}
