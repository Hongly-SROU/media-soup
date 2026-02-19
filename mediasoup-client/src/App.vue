<template>
  <div id="app">
    <nav>
      <router-link to="/stream">Streamer</router-link> |
      <router-link to="/viewer">Viewer</router-link>
    </nav>
    <router-view></router-view>
  </div>
</template>

<script>
export default {};
</script>
