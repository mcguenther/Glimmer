import { createApp } from 'vue';
import Lab from './Lab.vue';

// Scripts that take pictures drive the page through `window.lab`.
window.lab = createApp(Lab).mount('#app');
