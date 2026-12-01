<script setup>
import { computed } from 'vue';
import AppIcon from '../../components/AppIcon.vue';
import { state, goStep, steps } from '../store.js';
import { formatMoney } from '../money.js';

const q = computed(() => state.quote);
const base = computed(() => state.catalog.currency.base);
const ratesDate = computed(() => new Date(state.catalog.currency.ratesDate).toLocaleDateString('ru-RU'));
const sectionStep = (id) => steps.value.findIndex((s) => s.id === id);
const editStep = (s) => (s.id === 'system' ? 0 : s.id === 'custom' ? sectionStep('functions') : sectionStep(s.id));
</script>

<template>
  <div>
    <h2>Спецификация системы</h2>
    <p class="sub">Проверьте состав. Подробную спецификацию с ценами по каждой позиции мы подготовим и пришлём вам.</p>

    <div v-if="!q" class="loading">Считаем…</div>
    <template v-else>
      <div class="pkg-line">
        <AppIcon name="layers" :size="20" />
        Пакет <b>«{{ q.packageName }}»</b>, уровень системы {{ q.level }}
        <span v-if="q.auto" class="tag">подобран автоматически</span>
      </div>

      <div class="table" :class="{ busy: state.quoting }">
        <section v-for="s in q.sections" :key="s.id" class="sec">
          <header>
            <h3>{{ s.name }}</h3>
            <span class="sum">{{ s.id === 'custom' ? 'по запросу' : formatMoney(s.total, base) }}</span>
            <button v-if="editStep(s) >= 0" class="edit" :aria-label="`Изменить: ${s.name}`" @click="goStep(editStep(s))">Изменить</button>
          </header>
          <p v-if="s.id === 'system'" class="sys">Управляющий компьютер, ИБП, Zigbee-адаптер и накопитель данных</p>
          <ul v-else>
            <li v-for="(it, i) in s.items" :key="it.id || i">
              <span>{{ it.name }}</span>
              <span class="qty">{{ it.onRequest ? 'по запросу' : it.qty > 1 || s.id !== 'functions' ? `× ${it.qty}` : 'вкл.' }}</span>
            </li>
          </ul>
        </section>

        <div class="total">
          <span>Итого{{ q.isFrom ? ', от' : '' }}</span>
          <b>{{ formatMoney(q.total, base) }}</b>
        </div>
        <p v-if="state.currency !== base && q.totals[state.currency] != null" class="conv">
          ≈ {{ formatMoney(q.totals[state.currency], state.currency) }} по курсу на {{ ratesDate }}
        </p>
      </div>

      <p class="note">
        <AppIcon name="info" :size="16" />
        Предварительный расчёт. В стоимость устройств входят оборудование, подключение, настройка и обучение.
        Окончательная цена — после осмотра объекта инженером.
      </p>
    </template>
  </div>
</template>

<style scoped>
h2 {
  margin: 0 0 8px;
  font-size: 26px;
  letter-spacing: -0.01em;
}

.sub {
  margin: 0 0 20px;
  color: var(--muted);
}

.pkg-line {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
  padding: 14px 16px;
  border-radius: 14px;
  background: rgba(255, 181, 71, 0.1);
  margin-bottom: 16px;
}

.pkg-line svg {
  color: var(--accent);
}

.tag {
  padding: 2px 10px;
  border-radius: 999px;
  background: var(--fill-2);
  font-size: 13px;
  color: var(--muted);
}

.table {
  border: 1px solid var(--line);
  border-radius: 16px;
  overflow: hidden;
  transition: opacity 0.2s;
}

.table.busy {
  opacity: 0.6;
}

.sec {
  padding: 16px 18px;
  border-bottom: 1px solid var(--line);
}

.sec header {
  display: flex;
  align-items: baseline;
  gap: 12px;
}

h3 {
  margin: 0;
  font-size: 17px;
  flex: 1;
}

.sum {
  font-weight: 800;
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}

.edit {
  border: 0;
  background: none;
  color: var(--accent);
  font-size: 13px;
  font-weight: 700;
  padding: 0;
}

.sys {
  margin: 6px 0 0;
  color: var(--muted);
  font-size: 14px;
}

ul {
  list-style: none;
  padding: 0;
  margin: 8px 0 0;
  display: grid;
  gap: 4px;
}

li {
  display: flex;
  justify-content: space-between;
  gap: 12px;
  font-size: 15px;
  color: var(--muted);
}

.qty {
  white-space: nowrap;
  font-variant-numeric: tabular-nums;
}

.total {
  display: flex;
  justify-content: space-between;
  align-items: baseline;
  padding: 18px;
  background: var(--fill-2);
}

.total span {
  font-weight: 700;
}

.total b {
  font-size: 28px;
  letter-spacing: -0.02em;
  font-variant-numeric: tabular-nums;
}

.conv {
  margin: 0;
  padding: 0 18px 16px;
  background: var(--fill-2);
  text-align: right;
  color: var(--muted);
  font-size: 14px;
}

.note {
  display: flex;
  gap: 8px;
  margin: 16px 0 0;
  font-size: 14px;
  color: var(--muted);
}

.note svg {
  flex: none;
  margin-top: 3px;
  color: var(--accent);
}

.loading {
  color: var(--muted);
}

@media (max-width: 640px) {
  h2 {
    font-size: 22px;
  }

  .sec {
    padding: 14px;
  }

  .total b {
    font-size: 24px;
  }
}
</style>
