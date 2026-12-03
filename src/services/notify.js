// Browser (system) notifications. Shown through the service worker when it is active, so they
// also work in the installed app; clicking one opens the page in `link`.
export const browserNotificationsSupported = () => typeof window !== "undefined" && "Notification" in window;

export async function requestNotificationPermission() {
  if (!browserNotificationsSupported()) return "unsupported";
  if (Notification.permission !== "default") return Notification.permission;
  return Notification.requestPermission();
}

export async function showBrowserNotification(title, body, link = "") {
  if (!browserNotificationsSupported() || Notification.permission !== "granted") return;
  // every notification gets its own tag: with a shared tag ("Booking") the system would silently
  // replace the previous one instead of showing a new banner
  const options = {
    body,
    icon: `${import.meta.env.BASE_URL}icons/icon-192.png`,
    badge: `${import.meta.env.BASE_URL}icons/badge-96.png`,
    data: { link },
    tag: `skyway-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
  };
  try {
    const registration = await navigator.serviceWorker?.getRegistration();
    if (registration) await registration.showNotification(title, options);
    else new Notification(title, options);
  } catch {
    // some browsers allow notifications only from the service worker — ignore
  }
}