import { getRouter } from "./router.js";
import { createWebRtcTransport } from "./transport.js";

const peers = new Map();

export function socketHandler(io) {
  console.log("======== Socket handler initialized ========");

  io.on("connection", (socket) => {
    console.log("Client connected:", socket.id);
    peers.set(socket.id, {
      transports: new Map(),
      producers: new Map(),
      consumers: new Map(),
    });

    console.log("Total peers:", peers);

    // 1️⃣ RTP Capabilities
    socket.on("getRtpCapabilities", (callback) => {
      const router = getRouter();
      callback(router.rtpCapabilities);
    });

    // 2️⃣ Create transport
    socket.on("createTransport", async ({ direction }, callback) => {
      const peer = peers.get(socket.id);
      const transport = await createWebRtcTransport();
      peer.transports.set(transport.id, transport);
      console.log("direction >>>", direction, transport);
      if (direction)
        callback({
          id: transport.id,
          iceParameters: transport.iceParameters,
          iceCandidates: transport.iceCandidates,
          dtlsParameters: transport.dtlsParameters,
        });
    });

    // 3️⃣ Connect transport
    socket.on(
      "connectTransport",
      async ({ direction, dtlsParameters, transportId }, callback) => {
        console.log("direction >>>", direction);
        const peer = peers.get(socket.id);
        const transport = peer.transports.get(transportId);
        console.log("connectTransport >>>", transport);
        if (!transport) {
          console.error("connectTransport Transport not found:", transportId);
          return;
        }
        await transport.connect({ dtlsParameters });
        callback();
      },
    );

    socket.on("new-stream", async ({ producerId, transportId }, callback) => {
      // This event is no longer needed - removed
      callback({});
    });

    // 4️⃣ Produce
    socket.on(
      "produce",
      async ({ transportId, kind, rtpParameters }, callback) => {
        const peer = peers.get(socket.id);
        const transport = peer.transports.get(transportId);
        if (!transport)
          return console.error("produce Transport not found", transportId);
        const producer = await transport.produce({ kind, rtpParameters });
        peer.producers.set(producer.id, producer);

        console.log("Producer created:", producer.id, "of kind", kind);

        // Broadcast to all other clients
        socket.broadcast.emit("newProducer", {
          producerId: producer.id,
        });

        callback({ id: producer.id });
      },
    );
    socket.on(
      "consume",
      async ({ transportId, producerId, rtpCapabilities }, callback) => {
        const peer = peers.get(socket.id);
        const transport = peer.transports.get(transportId);

        if (!transport)
          return console.error("consume Transport not found", transportId);
        const consumer = await transport.consume({
          producerId,
          rtpCapabilities,
          paused: false,
        });
        peer.consumers.set(consumer.id, consumer);

        callback({
          id: consumer.id,
          producerId,
          kind: consumer.kind,
          rtpParameters: consumer.rtpParameters,
        });
      },
    );

    socket.on("disconnect", () => {
      console.log("Client disconnected:", socket.id);
      const peer = peers.get(socket.id);
      if (!peer) return;
      peer.consumers.forEach((c) => c.close());
      peer.producers.forEach((p) => p.close());
      peer.transports.forEach((t) => t.close());

      peers.delete(socket.id);
    });
  });
}
