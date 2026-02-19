import * as mediasoup from "mediasoup";

let worker;

export async function createWorker() {
  worker = await mediasoup.createWorker({
    rtcMinPort: 40000,
    rtcMaxPort: 49999,
  });

  worker.on("died", () => {
    console.error("Mediasoup Worker died");
    process.exit(1);
  });

  return worker;
}

export const getWorker = () => worker;
