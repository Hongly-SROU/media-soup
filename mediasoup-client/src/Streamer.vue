<template>
  <h1>Streamer</h1>
  <div class="streamer">
    <video ref="localVideo" autoplay playsinline></video>
    <button @click="startStreaming">Start Streaming</button>
  </div>
</template>
<style scoped>
.streamer {
  display: flex;
  flex-direction: row;
  align-items: center;
  justify-content: space-around;
}

video {
  width: 300px;
  height: 200px;
  background-color: black;
  margin: 10px;
}
</style>
<script>
import { ref } from "vue";
import { io } from "socket.io-client";
import { Device } from "mediasoup-client";

export default {
  setup() {
    const localVideo = ref(null);

    const socket = io("http://localhost:3000");
    let device;
    let producerTransport;

    async function startStreaming() {
      const rtpCapabilities = await getRouterRtpCapabilities();
      await loadDevice(rtpCapabilities);
      await createProducerTransport();
    }

    async function getRouterRtpCapabilities() {
      return new Promise((resolve, reject) => {
        socket.emit("getRtpCapabilities", (rtpCapabilities) => {
          if (!rtpCapabilities) reject(new Error("Failed to get router RTP capabilities"));
          else resolve(rtpCapabilities);
        });
      });
    }

    async function loadDevice(routerRtpCapabilities) {
      device = new Device();
      await device.load({ routerRtpCapabilities });
    }

    async function createProducerTransport() {

      const transportOptions = await new Promise((resolve) => {
        socket.emit("createTransport", { direction: "send" }, resolve);
      });

      // Add ICE servers for connectivity
      transportOptions.iceServers = [
        { urls: "stun:stun.l.google.com:19302" },
      ];

      producerTransport = device.createSendTransport(transportOptions);
      producerTransport.on('connect', async ({ dtlsParameters }, callback, errback) => {
        try {
          socket.emit(
            "connectTransport",
            { transportId: producerTransport.id, dtlsParameters, direction: "send" },
            () => {
              callback();
            }
          );
        } catch (error) {
          errback(error);
        }
      });

      producerTransport.on('connectionstatechange', (state) => {
        if (state == 'failed') {
          producerTransport.close();
          console.log('producer transport connection failed');
        }
      });

      producerTransport.on('produce', async ({ kind, rtpParameters }, callback, errback) => {
        try {
          socket.emit(
            "produce",
            { transportId: producerTransport.id, kind, rtpParameters },
            (response) => {
              console.log(`PRODUCER ${kind} ID >>>`, response.id);
              callback({ id: response.id });
            }
          );

        } catch (error) {
          errback(error);
        }
      });


      const stream = await navigator.mediaDevices.getUserMedia({
        video: true,
        audio: true
      });

      localVideo.value.srcObject = stream;

      for (const track of stream.getTracks()) {
        const producer = await producerTransport.produce({ track });
      }
      console.log('Streaming started');

    }

    return { localVideo, startStreaming };
  },
};
</script>
