<script setup>
import AppIcon from './AppIcon.vue';
import { site } from '../config.js';

const year = new Date().getFullYear();
</script>

<template>
  <footer class="footer">
    <div class="container footer__in">
      <div class="brand">
        <span class="mark"><AppIcon name="home" :size="18" :stroke="2.2" /></span>
        <div>
          <b>{{ site.brand }}</b> — {{ site.tagline }} под ключ
          <small>{{ site.company }}</small>
        </div>
      </div>
      <div class="links">
        <a :href="site.phoneHref">{{ site.phone }}</a>
        <a :href="`mailto:${site.email}`">{{ site.email }}</a>
        <a href="/privacy.html" target="_blank">Политика обработки данных</a>
      </div>
      <div class="copy">© {{ year }} {{ site.brand }}. {{ site.city }}</div>
    </div>
  </footer>
</template>

<style scoped>
.footer {
  border-top: 1px solid var(--line);
  padding: 36px 0;
  font-size: 15px;
  color: var(--muted);
}

.footer__in {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 20px 40px;
}

.brand {
  display: flex;
  align-items: center;
  gap: 12px;
}

.brand b {
  color: var(--text);
}

.brand small {
  display: block;
  font-size: 13px;
  color: var(--dim);
}

.mark {
  width: 34px;
  height: 34px;
  border-radius: 10px;
  display: grid;
  place-items: center;
  background: var(--accent-grad);
  color: var(--on-accent);
  flex: none;
}

.links {
  display: flex;
  flex-wrap: wrap;
  gap: 8px 24px;
}

.links a:hover {
  color: var(--text);
}

.copy {
  color: var(--dim);
  font-size: 14px;
}

@media (max-width: 760px) {
  .footer {
    padding-bottom: 100px;
  }
}
</style>
