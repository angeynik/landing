<script setup>
import { computed } from 'vue';
import AppIcon from '../../components/AppIcon.vue';
import LeadForm from '../../components/LeadForm.vue';
import { state } from '../store.js';
import { formatMoney } from '../money.js';
import { trackGoal } from '../../composables/useLead.js';

const extra = computed(() => ({ config: state.config }));
const q = computed(() => state.quote);
</script>

<template>
  <div class="contact">
    <div class="text">
      <h2>Получите подробную спецификацию</h2>
      <p class="sub">
        Оставьте имя и телефон — инженер пришлёт спецификацию с ценами по каждой позиции,
        уточнит детали объекта и ответит на вопросы. Это бесплатно и ни к чему не обязывает.
      </p>
      <div v-if="q" class="mini">
        <span>Пакет «{{ q.packageName }}»</span>
        <b>{{ q.isFrom ? 'от ' : '' }}{{ formatMoney(q.total, state.catalog.currency.base) }}</b>
      </div>
      <ul class="perks">
        <li><AppIcon name="check" :size="18" :stroke="2.6" />Спецификация: устройства, функции, цены</li>
        <li><AppIcon name="check" :size="18" :stroke="2.6" />Подскажем, где можно сэкономить</li>
        <li><AppIcon name="check" :size="18" :stroke="2.6" />Конфигурация сохранится — можно вернуться и изменить</li>
      </ul>
    </div>
    <div class="form">
      <LeadForm
        type="configurator"
        :extra="extra"
        source="конфигуратор"
        submit-label="Получить спецификацию"
        @success="trackGoal('configurator_lead')"
      />
    </div>
  </div>
</template>

<style scoped>
.contact {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 32px;
}

h2 {
  margin: 0 0 8px;
  font-size: 26px;
  letter-spacing: -0.01em;
}

.sub {
  margin: 0 0 20px;
  color: var(--muted);
}

.mini {
  display: flex;
  justify-content: space-between;
  align-items: baseline;
  gap: 12px;
  padding: 14px 16px;
  border-radius: 14px;
  background: rgba(255, 181, 71, 0.1);
  margin-bottom: 20px;
}

.mini b {
  font-size: 22px;
  font-variant-numeric: tabular-nums;
}

.perks {
  list-style: none;
  padding: 0;
  margin: 0;
  display: grid;
  gap: 10px;
  font-weight: 600;
  font-size: 15px;
}

.perks li {
  display: flex;
  gap: 10px;
  align-items: flex-start;
}

.perks svg {
  flex: none;
  margin-top: 3px;
  color: var(--ok);
}

@media (max-width: 860px) {
  .contact {
    grid-template-columns: 1fr;
  }

  h2 {
    font-size: 22px;
  }
}
</style>
