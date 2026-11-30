import { createApp } from 'vue';
import App from './App.vue';
import { captureUtm } from './composables/useLead.js';
import { reveal } from './utils/reveal.js';
import { startThemeClock } from './composables/useTheme.js';
import './styles.css';

captureUtm();
startThemeClock();
createApp(App).directive('reveal', reveal).mount('#app');
