<script setup>
import AppIcon from './AppIcon.vue';
import { packages, packageBase } from '../config.js';
import { openLead } from '../store.js';
import { trackGoal } from '../composables/useLead.js';

function choose(p) {
  trackGoal('package_click', { package: p.name });
  openLead({
    type: 'install',
    title: `Пакет «${p.name}»`,
    subtitle: 'Инженер уточнит детали объекта и подготовит точную смету. Состав пакета можно изменить.',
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
          Три готовых решения — от базовой безопасности до полной автоматизации.
          Любой пакет можно дополнить или расширить позже без переделок.
        </p>
      </div>

      <div class="grid">
        <article
          v-for="(p, i) in packages"
          :key="p.id"
          v-reveal="i * 90"
          class="pkg"
          :class="{ popular: p.popular }"
        >
          <div v-if="p.popular" class="pkg__badge">Выбирают чаще всего</div>
          <h3>{{ p.name }}</h3>
          <p class="pkg__tagline">{{ p.tagline }}</p>
          <p class="pkg__for"><AppIcon name="home" :size="16" />{{ p.forWhom }}</p>

          <div class="pkg__price">
            <b v-if="p.price">{{ p.price }}</b>
            <template v-else>
              <b>Цена после расчёта</b>
              <small>Бесплатный расчёт под ваш объект</small>
            </template>
          </div>

          <ul>
            <li v-for="(item, k) in p.includes" :key="item" :class="{ inherit: k === 0 && item.startsWith('Всё из') }">
              <AppIcon :name="k === 0 && item.startsWith('Всё из') ? 'layers' : 'check'" :size="18" :stroke="2.4" />
              {{ item }}
            </li>
          </ul>

          <button class="btn btn--block" :class="p.popular ? 'btn--primary' : 'btn--ghost'" @click="choose(p)">
            Выбрать «{{ p.name }}»
            <AppIcon name="arrow" :size="18" :stroke="2.2" />
          </button>
        </article>
      </div>

      <div v-reveal class="base card">
        <span class="base__title">В каждый пакет входит:</span>
        <span v-for="b in packageBase" :key="b" class="base__item"><AppIcon name="check" :size="18" :stroke="2.6" />{{ b }}</span>
      </div>

      <p v-reveal class="hint">
        Не знаете, что выбрать?
        <a href="#quiz">Ответьте на 4 вопроса <AppIcon name="arrow" :size="16" :stroke="2.2" /></a>
        — подберём комплектацию под ваш объект.
      </p>
    </div>
  </section>
</template>

<style scoped>
.grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 24px;
  align-items: stretch;
}

.pkg {
  position: relative;
  display: flex;
  flex-direction: column;
  padding: 34px 28px 28px;
  border-radius: 24px;
  background: var(--surface);
  border: 1px solid var(--line);
  transition: transform 0.25s, border-color 0.25s, box-shadow 0.25s;
}

.pkg:hover {
  transform: translateY(-4px);
  border-color: var(--line-3);
}

.pkg.popular {
  background: var(--card-grad);
  border: 2px solid transparent;
  background-image: var(--card-grad), var(--accent-grad);
  background-origin: border-box;
  background-clip: padding-box, border-box;
  box-shadow: var(--shadow), var(--glow);
  transform: translateY(-12px);
}

.pkg.popular:hover {
  transform: translateY(-16px);
}

.pkg__badge {
  position: absolute;
  top: -15px;
  left: 50%;
  transform: translateX(-50%);
  padding: 6px 16px;
  border-radius: 999px;
  background: var(--accent-grad);
  color: var(--on-accent);
  font-size: 13px;
  font-weight: 800;
  white-space: nowrap;
  box-shadow: var(--glow);
}

h3 {
  margin: 0 0 6px;
  font-size: 28px;
  letter-spacing: -0.02em;
}

.popular h3 {
  color: var(--accent);
}

.pkg__tagline {
  margin: 0 0 12px;
  font-weight: 600;
}

.pkg__for {
  display: flex;
  align-items: center;
  gap: 8px;
  margin: 0;
  color: var(--muted);
  font-size: 15px;
}

.pkg__for svg {
  color: var(--accent);
  flex: none;
}

.pkg__price {
  margin: 22px 0;
  padding: 16px 0;
  border-top: 1px solid var(--line);
  border-bottom: 1px solid var(--line);
}

.pkg__price b {
  display: block;
  font-size: 24px;
  letter-spacing: -0.01em;
}

.pkg__price small {
  color: var(--ok);
  font-size: 14px;
  font-weight: 600;
}

ul {
  list-style: none;
  padding: 0;
  margin: 0 0 28px;
  display: grid;
  gap: 12px;
  flex: 1;
  align-content: start;
}

li {
  display: flex;
  gap: 10px;
  align-items: flex-start;
  font-size: 15px;
  line-height: 1.45;
}

li svg {
  flex: none;
  margin-top: 2px;
  color: var(--ok);
}

li.inherit {
  font-weight: 700;
  color: var(--accent);
}

li.inherit svg {
  color: var(--accent);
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

@media (max-width: 1024px) {
  .grid {
    grid-template-columns: 1fr;
    max-width: 520px;
    margin: 0 auto;
    gap: 32px;
  }

  .pkg.popular,
  .pkg.popular:hover {
    transform: none;
  }
}

@media (max-width: 560px) {
  .pkg {
    padding: 30px 20px 22px;
  }

  .base {
    justify-content: flex-start;
    padding: 18px;
  }
}
</style>
