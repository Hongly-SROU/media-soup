import { createRouter, createWebHistory } from "vue-router";
import Streamer from "./Streamer.vue";
import Viewer from "./Viewer.vue";

const routes = [
  { path: "/stream", component: Streamer },
  { path: "/viewer", component: Viewer },
];

const router = createRouter({
  history: createWebHistory(), // uses browser history mode
  routes,
});

export default router;
