<script setup>
import { ref, onMounted } from 'vue';
import AppIcon from './AppIcon.vue';
import { packageBase } from '../config.js';
import { openLead } from '../store.js';
import { trackGoal } from '../composables/useLead.js';
import { formatMoney } from '../configurator/money.js';

// Пакеты и цены «от» — из каталога конфигуратора (data/configurator.json), как и в самом конфигураторе.
const packages = ref([]);
const currency = ref('BYN');
const failed = ref(false);

onMounted(async () => {
  try {
    const res = await fetch('/api/configurator');
    const data = await res.json();
    if (!data.ok) throw new Error();
    packages.value = data.catalog.packages;
    currency.value = data.catalog.currency.base;
  } catch {
    failed.value = true;
  }
});

const confUrl = (p) => `/configurator/?package=${encodeURIComponent(p.id)}`;

function consult(p) {
  trackGoal('package_click', { package: p.name });
  openLead({
    type: 'install',
    title: `Пакет «${p.name}»`,
    subtitle: 'Инженер уточнит детали объекта и подготовит точную смету.',
    source: `пакет ${p.name}`,
    extra: { package: p.name },
  });
}
</script>

<template>
  <section id="packages" class="section section--alt">
    <div class="container">
      <div v-reveal class="section-head section-head--center">
        <div class="eyebrow">Пакеты</div>
        <h2 class="h2">Выберите свой уровень комфорта</h2>
        <p class="lead">
          Четыре уровня системы — от контроля и безопасности до проекта без ограничений.
          Выберите пакет и соберите состав в конфигураторе: стоимость посчитается сразу.
        </p>
      </div>

      <div v-if="packages.length" class="grid">
        <article v-for="(p, i) in packages" :key="p.id" v-reveal="i * 80" class="pkg" :class="{ popular: p.popular }">
          <div v-if="p.popular" class="pkg__badge">Выбирают чаще всего</div>
          <div class="pkg__level">Уровень {{ p.level }}</div>
          <h3>{{ p.name }}</h3>
          <p class="pkg__tagline">{{ p.tagline }}</p>
          <p class="pkg__for"><AppIcon name="home" :size="16" />{{ p.forWhom }}</p>

          <div class="pkg__price">
            <small>от</small> <b>{{ formatMoney(p.fromPrice, currency) }}</b>
          </div>

          <ul>
            <li v-for="(item, k) in p.highlights" :key="item" :class="{ inherit: k === 0 && item.startsWith('Всё из') }">
              <AppIcon :name="k === 0 && item.startsWith('Всё из') ? 'layers' : 'check'" :size="18" :stroke="2.4" />
              {{ item }}
            </li>
          </ul>

          <a class="btn btn--block" :class="p.popular ? 'btn--primary' : 'btn--ghost'" :href="confUrl(p)">
            Собрать «{{ p.name }}»
            <AppIcon name="arrow" :size="18" :stroke="2.2" />
          </a>
          <button class="consult" @click="consult(p)">или получить консультацию</button>
        </article>
      </div>

      <div v-else-if="failed" class="fallback card">
        <p>Не удалось загрузить пакеты. Соберите систему в конфигураторе или получите консультацию.</p>
        <a class="btn btn--primary" href="/configurator/">Открыть конфигуратор</a>
      </div>

      <div v-else class="grid grid--skeleton" aria-hidden="true">
        <div v-for="i in 4" :key="i" class="pkg skeleton" />
      </div>

      <div v-reveal class="base card">
        <span class="base__title">В стоимость входит:</span>
        <span v-for="b in packageBase" :key="b" class="base__item"><AppIcon name="check" :size="18" :stroke="2.6" />{{ b }}</span>
      </div>

      <p v-reveal class="hint">
        Не знаете, что выбрать?
        <a href="#quiz">Ответьте на 4 вопроса <AppIcon name="arrow" :size="16" :stroke="2.2" /></a>
        или <a href="/configurator/">соберите систему в конфигураторе</a>.
      </p>
    </div>
  </section>
</template>

<style scoped>
.grid {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 20px;
  align-items: stretch;
}

.pkg {
  position: relative;
  display: flex;
  flex-direction: column;
  padding: 30px 22px 22px;
  border-radius: 24px;
  background: var(--surface);
  border: 1px solid var(--line);
  transition: transform 0.25s, border-color 0.25s;
}

.pkg:hover {
  transform: translateY(-4px);
  border-color: var(--line-3);
}

.pkg.popular {
  border: 2px solid transparent;
  background-image: var(--card-grad), var(--accent-grad);
  background-origin: border-box;
  background-clip: padding-box, border-box;
  box-shadow: var(--shadow), var(--glow);
}

.pkg__badge {
  position: absolute;
  top: -14px;
  left: 50%;
  transform: translateX(-50%);
  padding: 5px 14px;
  border-radius: 999px;
  background: var(--accent-grad);
  color: var(--on-accent);
  font-size: 12px;
  font-weight: 800;
  white-space: nowrap;
}

.pkg__level {
  font-size: 12px;
  font-weight: 700;
  letter-spacing: 0.1em;
  text-transform: uppercase;
  color: var(--dim);
}

h3 {
  margin: 4px 0 6px;
  font-size: 25px;
  letter-spacing: -0.02em;
}

.popular h3 {
  color: var(--accent);
}

.pkg__tagline {
  margin: 0 0 10px;
  font-weight: 600;
  font-size: 15px;
}

.pkg__for {
  display: flex;
  align-items: center;
  gap: 8px;
  margin: 0;
  color: var(--muted);
  font-size: 14px;
}

.pkg__for svg {
  color: var(--accent);
  flex: none;
}

.pkg__price {
  margin: 18px 0;
  padding: 14px 0;
  border-top: 1px solid var(--line);
  border-bottom: 1px solid var(--line);
}

.pkg__price small {
  color: var(--muted);
  font-size: 15px;
}

.pkg__price b {
  font-size: 26px;
  letter-spacing: -0.02em;
}

ul {
  list-style: none;
  padding: 0;
  margin: 0 0 24px;
  display: grid;
  gap: 10px;
  flex: 1;
  align-content: start;
}

li {
  display: flex;
  gap: 9px;
  align-items: flex-start;
  font-size: 14px;
  line-height: 1.45;
}

li svg {
  flex: none;
  margin-top: 1px;
  color: var(--ok);
}

li.inherit {
  font-weight: 700;
  color: var(--accent);
}

li.inherit svg {
  color: var(--accent);
}

.consult {
  margin-top: 10px;
  border: 0;
  background: none;
  color: var(--muted);
  font-size: 14px;
  text-decoration: underline;
  text-underline-offset: 3px;
}

.consult:hover {
  color: var(--text);
}

.skeleton {
  min-height: 520px;
  background: linear-gradient(100deg, var(--surface) 30%, var(--fill-2) 50%, var(--surface) 70%) 0 0 / 300% 100%;
  animation: shimmer 1.4s infinite linear;
}

@keyframes shimmer {
  to { background-position: -150% 0; }
}

.fallback {
  padding: 28px;
  text-align: center;
  display: grid;
  gap: 16px;
  justify-items: center;
}

.fallback p {
  margin: 0;
  color: var(--muted);
}

.base {
  margin-top: 40px;
  padding: 20px 26px;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: center;
  gap: 12px 28px;
}

.base__title {
  font-weight: 700;
}

.base__item {
  display: flex;
  align-items: center;
  gap: 8px;
  color: var(--muted);
}

.base__item svg {
  color: var(--ok);
}

.hint {
  margin: 28px 0 0;
  text-align: center;
  color: var(--muted);
}

.hint a {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  color: var(--accent);
  font-weight: 700;
}

.hint a:hover {
  text-decoration: underline;
}

@media (max-width: 1140px) {
  .grid {
    grid-template-columns: repeat(2, 1fr);
    gap: 28px 20px;
  }
}

@media (max-width: 640px) {
  .grid {
    grid-template-columns: 1fr;
    max-width: 480px;
    margin: 0 auto;
  }

  .pkg {
    padding: 28px 18px 20px;
  }

  .base {
    justify-content: flex-start;
    padding: 18px;
  }
}
</style>
