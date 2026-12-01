<script setup>
import { ref, computed } from 'vue';
import AppIcon from '../../components/AppIcon.vue';
import { state, currentPackage, toggleFunction, addCustom, removeCustom, goStep, steps } from '../store.js';
import { functionInPackage, requirementsMet, getGroup, getDevice, minPackageForFunction, getPackage, MAX_CUSTOM, MAX_CUSTOM_LEN } from '../rules.js';

const cat = computed(() => state.catalog);
const inPkg = computed(() => cat.value.functions.filter((f) => functionInPackage(f, currentPackage.value.id)));
const higher = computed(() => cat.value.functions.filter((f) => !functionInPackage(f, currentPackage.value.id)));

const isOn = (f) => !state.config.disabledFunctions.includes(f.id) && requirementsMet(cat.value, state.config, f);
const needs = (f) => (requirementsMet(cat.value, state.config, f) ? '' : f.requires.map((r) => getGroup(cat.value, r)?.name || getDevice(cat.value, r)?.name).join(' или '));

/** Шаг, где выбираются устройства, нужные функции. */
function stepFor(f) {
  const r = f.requires[0];
  const dev = getDevice(cat.value, r) || cat.value.devices.find((d) => d.group === r);
  return steps.value.findIndex((s) => s.id === dev?.step);
}

const customText = ref('');
function add() {
  addCustom(customText.value);
  customText.value = '';
}
</script>

<template>
  <div>
    <h2>Функции системы</h2>
    <p class="sub">
      Функции пакета «{{ currentPackage.name }}» уже включены — отключите ненужные.
      Функции старших пакетов можно добавить: предложим перейти на подходящий пакет.
    </p>

    <h3>Входят в пакет «{{ currentPackage.name }}»</h3>
    <ul class="list">
      <li v-for="f in inPkg" :key="f.id" class="fn" :class="{ on: isOn(f), wait: !!needs(f) }">
        <div class="fn__text">
          <b>{{ f.name }}</b>
          <p>{{ f.description }}</p>
          <span v-if="needs(f)" class="need">
            <AppIcon name="info" :size="14" />Нужны устройства: {{ needs(f) }}.
            <a href="#" @click.prevent="goStep(stepFor(f))">Добавить</a>
          </span>
        </div>
        <button
          class="switch"
          :class="{ on: isOn(f) }"
          role="switch"
          :aria-checked="isOn(f)"
          :aria-label="f.name"
          :disabled="!!needs(f)"
          @click="toggleFunction(f.id)"
        />
      </li>
    </ul>

    <template v-if="higher.length">
      <h3>Доступны в других пакетах</h3>
      <ul class="list">
        <li v-for="f in higher" :key="f.id" class="fn fn--locked">
          <div class="fn__text">
            <b>{{ f.name }}</b>
            <p>{{ f.description }}</p>
          </div>
          <button class="btn btn--ghost add" @click="toggleFunction(f.id)">
            <AppIcon name="plus" :size="16" :stroke="2.4" />
            {{ getPackage(cat, minPackageForFunction(cat, f.id))?.name }}
          </button>
        </li>
      </ul>
    </template>

    <h3>Свои устройства и функции</h3>
    <p class="custom-note">
      Нужно что-то особенное — сауна, бассейн, полив, ворота? Опишите, инженер рассчитает отдельно
      (пакет «Индивидуальный», в расчёте — «по запросу»).
    </p>
    <form class="custom" @submit.prevent="add">
      <input
        v-model="customText"
        type="text"
        :maxlength="MAX_CUSTOM_LEN"
        placeholder="Например: управление поливом участка"
        aria-label="Своё устройство или функция"
      />
      <button class="btn btn--ghost" type="submit" :disabled="!customText.trim() || state.config.custom.length >= MAX_CUSTOM">
        <AppIcon name="plus" :size="16" :stroke="2.4" />Добавить
      </button>
    </form>
    <ul v-if="state.config.custom.length" class="custom-list">
      <li v-for="(c, i) in state.config.custom" :key="i">
        <span>{{ c }}</span>
        <button :aria-label="`Удалить: ${c}`" @click="removeCustom(i)"><AppIcon name="trash" :size="16" /></button>
      </li>
    </ul>
  </div>
</template>

<style scoped>
h2 {
  margin: 0 0 8px;
  font-size: 26px;
  letter-spacing: -0.01em;
}

.sub {
  margin: 0 0 8px;
  color: var(--muted);
}

h3 {
  margin: 26px 0 12px;
  font-size: 15px;
  text-transform: uppercase;
  letter-spacing: 0.08em;
  color: var(--muted);
}

.list {
  list-style: none;
  padding: 0;
  margin: 0;
  display: grid;
  gap: 10px;
}

.fn {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  padding: 16px 18px;
  border-radius: 16px;
  border: 1px solid var(--line);
  background: var(--fill);
}

.fn.on {
  border-color: rgba(255, 181, 71, 0.45);
}

.fn__text p {
  margin: 2px 0 0;
  font-size: 14px;
  color: var(--muted);
}

.need {
  display: inline-flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 6px;
  margin-top: 6px;
  font-size: 13px;
  color: var(--muted);
}

.need a {
  color: var(--accent);
  font-weight: 700;
}

.fn--locked {
  border-style: dashed;
}

.add {
  min-height: 40px;
  padding: 0 14px;
  font-size: 14px;
  flex: none;
}

.switch {
  position: relative;
  flex: none;
  width: 52px;
  height: 30px;
  border-radius: 999px;
  border: 0;
  background: var(--track);
  transition: background 0.2s;
}

.switch::after {
  content: '';
  position: absolute;
  top: 3px;
  left: 3px;
  width: 24px;
  height: 24px;
  border-radius: 50%;
  background: #fff;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.3);
  transition: transform 0.2s;
}

.switch.on {
  background: var(--accent-2);
}

.switch.on::after {
  transform: translateX(22px);
}

.switch:disabled {
  opacity: 0.45;
  cursor: default;
}

.custom-note {
  margin: -4px 0 12px;
  color: var(--muted);
  font-size: 15px;
}

.custom {
  display: flex;
  gap: 10px;
}

.custom input {
  flex: 1;
  min-width: 0;
  padding: 13px 16px;
  border-radius: var(--radius-sm);
  border: 1px solid var(--line-2);
  background: var(--fill);
}

.custom input:focus {
  outline: none;
  border-color: var(--accent);
}

.custom .btn {
  min-height: 50px;
}

.custom-list {
  list-style: none;
  padding: 0;
  margin: 12px 0 0;
  display: grid;
  gap: 8px;
}

.custom-list li {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 12px;
  padding: 10px 12px 10px 16px;
  border-radius: 12px;
  background: var(--fill-2);
}

.custom-list button {
  width: 36px;
  height: 36px;
  border: 0;
  border-radius: 10px;
  background: transparent;
  color: var(--muted);
  display: grid;
  place-items: center;
  flex: none;
}

.custom-list button:hover {
  color: var(--danger);
}

@media (max-width: 640px) {
  h2 {
    font-size: 22px;
  }

  .fn {
    padding: 14px;
  }

  .fn--locked {
    flex-direction: column;
    align-items: stretch;
  }

  .custom {
    flex-direction: column;
  }
}
</style>
