// Call on logout: the saved API answers belong to the user who leaves.
// (Actions still waiting in the outbox are kept and only sent with that user's next login.)
export async function clearOfflineUserData() {
  try {
    const registration = await navigator.serviceWorker?.getRegistration();
    registration?.active?.postMessage({ type: "CLEAR_USER_DATA" });
  } catch {
    // no service worker: nothing saved
  }

  try {
    const keys = await caches.keys();
    await Promise.all(
      keys
        .filter((key) => key.endsWith("-api"))
        .map((key) => caches.delete(key)),
    );
  } catch {
    // Cache API not available
  }
}
