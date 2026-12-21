export function profilePicture(image: string | null | undefined): string {
  const source = image?.trim();
  return source && !/^(?:https?:\/\/[^/]+\/|\/)?(?:avatar\.svg|avatars\/avatar-(?:curly-lady|suited-man|turtleneck-lady)\.svg)(?:[?#].*)?$/i.test(source)
    ? source
    : "/avatar.svg";
}
