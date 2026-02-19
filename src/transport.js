import { getRouter } from "./router.js";

export async function createWebRtcTransport() {
  const router = getRouter();

  const transport = await router.createWebRtcTransport({
    listenIps: [{ ip: "0.0.0.0", announcedIp: "192.168.112.36" }],
    enableUdp: true,
    enableTcp: true,
    preferUdp: true,
  });

  return transport;
}
