<script setup>
import AppIcon from '../../components/AppIcon.vue';
import { state, currentPackage, choosePackage, goStep } from '../store.js';
import { formatMoney } from '../money.js';

function pick(id) {
  choosePackage(id);
}
</script>

<template>
  <div>
    <h2>С какого пакета начнём?</h2>
    <p class="sub">
      Пакет задаёт уровень системы и сколько устройств можно подключить. Его можно сменить на любом шаге —
      или не выбирать вовсе: мы подберём минимальный подходящий сами.
    </p>

    <div class="grid">
      <button
        v-for="p in state.catalog.packages"
        :key="p.id"
        class="pkg"
        :class="{ active: state.config.package === p.id, popular: p.popular }"
        :aria-pressed="state.config.package === p.id"
        @click="pick(p.id)"
      >
        <span v-if="p.popular" class="badge">Популярный</span>
        <span class="pkg__head">
          <b>{{ p.name }}</b>
          <span class="radio" />
        </span>
        <span class="pkg__tag">{{ p.tagline }}</span>
        <span class="pkg__price">от {{ formatMoney(p.fromPrice, state.catalog.currency.base) }}</span>
        <ul>
          <li v-for="h in p.highlights.slice(0, 4)" :key="h"><AppIcon name="check" :size="15" :stroke="2.6" />{{ h }}</li>
        </ul>
      </button>
    </div>

    <button class="auto" :class="{ active: !state.config.package }" :aria-pressed="!state.config.package" @click="pick(null)">
      <span class="radio" />
      <span>
        <b>Не знаю — подберите за меня</b>
        <small v-if="!state.config.package">Сейчас подходит пакет «{{ currentPackage.name }}». Он будет меняться по мере выбора устройств.</small>
        <small v-else>Пакет будет подбираться автоматически по выбранным устройствам</small>
      </span>
    </button>

    <p class="hint">
      <AppIcon name="info" :size="18" />
      Дальше — устройства по разделам. <a href="#" @click.prevent="goStep(1)">Перейти к выбору устройств</a>
    </p>
  </div>
</template>

<style scoped>
h2 {
  margin: 0 0 8px;
  font-size: 26px;
  letter-spacing: -0.01em;
}

.sub {
  margin: 0 0 24px;
  color: var(--muted);
}

.grid {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 14px;
}

.pkg {
  position: relative;
  display: flex;
  flex-direction: column;
  gap: 6px;
  padding: 20px;
  border-radius: 18px;
  border: 1.5px solid var(--line-2);
  background: var(--fill);
  text-align: left;
  transition: border-color 0.15s, background 0.15s;
}

.pkg:hover {
  border-color: var(--line-3);
}

.pkg.active {
  border-color: var(--accent);
  background: rgba(255, 181, 71, 0.08);
}

.badge {
  position: absolute;
  top: -11px;
  right: 16px;
  padding: 3px 10px;
  border-radius: 999px;
  background: var(--accent-grad);
  color: var(--on-accent);
  font-size: 12px;
  font-weight: 800;
}

.pkg__head {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.pkg__head b {
  font-size: 21px;
}

.pkg__tag {
  color: var(--muted);
  font-size: 15px;
}

.pkg__price {
  font-weight: 800;
  font-size: 18px;
  color: var(--accent);
  margin: 4px 0 6px;
}

ul {
  list-style: none;
  padding: 0;
  margin: 0;
  display: grid;
  gap: 5px;
  font-size: 14px;
  color: var(--muted);
}

li {
  display: flex;
  gap: 8px;
  align-items: flex-start;
}

li svg {
  flex: none;
  margin-top: 3px;
  color: var(--ok);
}

.radio {
  flex: none;
  width: 22px;
  height: 22px;
  border-radius: 50%;
  border: 2px solid var(--line-3);
  position: relative;
}

.active .radio {
  border-color: var(--accent);
}

.active .radio::after {
  content: '';
  position: absolute;
  inset: 4px;
  border-radius: 50%;
  background: var(--accent);
}

.auto {
  margin-top: 14px;
  width: 100%;
  display: flex;
  align-items: center;
  gap: 14px;
  padding: 16px 20px;
  border-radius: 18px;
  border: 1.5px dashed var(--line-3);
  background: transparent;
  text-align: left;
}

.auto.active {
  border-style: solid;
  border-color: var(--accent);
  background: rgba(255, 181, 71, 0.08);
}

.auto small {
  display: block;
  color: var(--muted);
  font-size: 14px;
}

.hint {
  display: flex;
  align-items: center;
  gap: 8px;
  margin: 20px 0 0;
  color: var(--muted);
  font-size: 15px;
}

.hint svg {
  color: var(--accent);
  flex: none;
}

.hint a {
  color: var(--accent);
  font-weight: 700;
}

@media (max-width: 640px) {
  .grid {
    grid-template-columns: 1fr;
  }

  h2 {
    font-size: 22px;
  }
}
</style>
