import { createApp } from 'vue';
import ConfiguratorApp from './ConfiguratorApp.vue';
import { captureUtm } from '../composables/useLead.js';
import { startThemeClock } from '../composables/useTheme.js';
import '../styles.css';

captureUtm();
startThemeClock();
createApp(ConfiguratorApp).mount('#app');
