// Full link to a page of the app (hash routes), e.g. for invites and "follow my flight".
export function shareUrl(path) {
  return `${window.location.origin}${window.location.pathname}#${path}`;
}
