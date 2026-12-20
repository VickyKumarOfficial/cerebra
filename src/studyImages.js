// The research posters and grasp stills share 540px phone exports.
export function studySources(image, width) {
  const small = image.replace('/art/', '/art/small/').replace('.webp', '-540.webp')
  return `${small} 540w, ${image} ${width}w`
}
