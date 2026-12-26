// Preserve pre-V2 bookmarks and QR invitations, including custom room names.
export function classicLocation(url) {
  return url.searchParams.get('mode')==='classic' || url.searchParams.has('room') ||
    ['#kamera','#jejak-santa','#stage','#cctv'].includes(url.hash);
}
