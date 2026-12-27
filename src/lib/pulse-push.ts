import { pulse } from "./pulse";
export const publicKey = import.meta.env["VITE_PULSE_VAPID_PUBLIC_KEY"] as string | undefined;
export async function manager() {
  if (!("serviceWorker" in navigator) || !("PushManager" in window) || !("Notification" in window))
    return;
  const registration = await navigator.serviceWorker.getRegistration("/");
  if (registration?.active?.scriptURL === location.origin + "/eternal-sw.js")
    return registration.pushManager;
  return undefined;
}
export async function disablePush() {
  const device = await (await manager())?.getSubscription();
  if (!device) return;
  try {
    await pulse("unsubscribe", { endpoint: device.endpoint });
  } finally {
    await device.unsubscribe();
  }
}
export async function enablePush() {
  if (!publicKey || (await Notification.requestPermission()) !== "granted")
    throw new Error("Permissão de notificações necessária.");
  const push = await manager();
  if (!push) throw new Error("Abra a versão instalada ou o site em HTTPS.");
  const device = await push.subscribe({ userVisibleOnly: true, applicationServerKey: publicKey });
  const { endpoint, keys } = device.toJSON();
  try {
    await pulse("subscribe", { endpoint, keys });
  } catch (error) {
    await device.unsubscribe();
    throw error;
  }
}
