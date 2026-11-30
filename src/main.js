import { createApp } from 'vue';
import App from './App.vue';
import { captureUtm } from './composables/useLead.js';
import { reveal } from './utils/reveal.js';
import './styles.css';

captureUtm();
createApp(App).directive('reveal', reveal).mount('#app');
