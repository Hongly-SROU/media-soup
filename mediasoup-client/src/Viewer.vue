<template>
  <div>
    <h1>Viewer</h1>
    <video ref="remoteVideo" autoplay playsinline></video>
  </div>
</template>

<script>
import { ref, onMounted } from "vue";
import { io } from "socket.io-client";
import { Device } from "mediasoup-client";

export default {
  setup() {
    const remoteVideo = ref(null);
    const socket = io("http://localhost:3000");


    let device;
    let recvTransport;
    const remoteStream = new MediaStream();

    async function initDevice() {
      const rtpCapabilities = await new Promise((resolve) => {
        socket.emit("getRtpCapabilities", resolve);
      });

      device = new Device();
      await device.load({ routerRtpCapabilities: rtpCapabilities });
    }

    async function createRecvTransport() {
      return new Promise((resolve) => {
        socket.emit(
          "createTransport",
          { direction: "recv" },
          (params) => {
            // Add ICE servers for connectivity
            params.iceServers = [
              { urls: "stun:stun.l.google.com:19302" },// 
            ];

            recvTransport = device.createRecvTransport(params);
            recvTransport.on(
              "connect",
              ({ dtlsParameters }, callback) => {
                socket.emit(
                  "connectTransport",
                  { direction: "recv", dtlsParameters, transportId: recvTransport.id },
                  callback
                );
              }
            );

            recvTransport.on("connectionstatechange", (state) => {
              console.log("Recv transport state:", state);
            });

            resolve();
          }
        );
      });
    }

    async function consume(producerId) {
      socket.emit(
        "consume",
        {
          producerId,
          transportId: recvTransport.id,
          rtpCapabilities: device.rtpCapabilities,
        },
        async (consumerInfo) => {
          console.log("Consumer Info:", consumerInfo);
          const consumer = await recvTransport.consume({
            id: consumerInfo.id,
            producerId: consumerInfo.producerId,
            kind: consumerInfo.kind,
            rtpParameters: consumerInfo.rtpParameters,
          });

          remoteStream.addTrack(consumer.track);
          console.log("Track added to remote stream:", consumer.track);
          remoteVideo.value.srcObject = remoteStream;
        }
      );
    }

    onMounted(async () => {
      await initDevice();
      await createRecvTransport()

      socket.on("newProducer", async ({ producerId }) => {
        console.log("New producer available:", producerId);
        await consume(producerId);
      });
    });


    return { remoteVideo };
  },
};
</script>
