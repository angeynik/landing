<script setup>
import { computed } from 'vue';
import AppIcon from '../../components/AppIcon.vue';
import LeadForm from '../../components/LeadForm.vue';
import { state } from '../store.js';
import { formatMoney } from '../money.js';
import { trackGoal } from '../../composables/useLead.js';
import { site } from '../../config.js';

const extra = computed(() => ({ config: state.config, currency: state.currency }));
const q = computed(() => state.quote);

function onSent(data) {
  state.sent = { at: Date.now(), telegramLink: data?.telegramLink || null };
  trackGoal('configurator_lead');
}
function openTelegram() {
  trackGoal('configurator_telegram');
}
</script>

<template>
  <div class="contact">
    <!-- после отправки -->
    <div v-if="state.sent" class="sent">
      <div class="sent__icon"><AppIcon name="check" :size="34" :stroke="2.4" /></div>
      <template v-if="state.sent.telegramLink">
        <h2>Спецификация готова</h2>
        <p class="sub">
          Получите PDF с ценами по каждой позиции в Telegram: откроется наш бот —
          нажмите <b>«Запустить»</b>, и он сразу пришлёт файл.
        </p>
        <a class="btn btn--primary btn--lg tg" :href="state.sent.telegramLink" target="_blank" rel="noopener" @click="openTelegram">
          <AppIcon name="send" :size="22" />Получить PDF в Telegram
        </a>
        <p class="small">
          Нет Telegram? Ничего страшного — инженер свяжется с вами в течение {{ site.responseTime }}
          в рабочее время и пришлёт спецификацию удобным способом.
        </p>
      </template>
      <template v-else>
        <h2>Заявка принята!</h2>
        <p class="sub">
          Инженер свяжется с вами в течение {{ site.responseTime }} в рабочее время ({{ site.workHours }})
          и пришлёт подробную спецификацию с ценами по позициям.
        </p>
      </template>
      <p class="small">Захотите что-то поменять — просто измените конфигурацию и отправьте заново.</p>
    </div>

    <template v-else>
      <div class="text">
        <h2>Получите подробную спецификацию</h2>
        <p class="sub">
          Оставьте имя и телефон — и получите PDF-спецификацию с ценами по каждой позиции в Telegram.
          Инженер уточнит детали объекта и ответит на вопросы. Это бесплатно и ни к чему не обязывает.
        </p>
        <div v-if="q" class="mini">
          <span>Пакет «{{ q.packageName }}»</span>
          <b>{{ q.isFrom ? 'от ' : '' }}{{ formatMoney(q.total, state.catalog.currency.base) }}</b>
        </div>
        <ul class="perks">
          <li><AppIcon name="check" :size="18" :stroke="2.6" />PDF: устройства, функции, цены по позициям</li>
          <li><AppIcon name="check" :size="18" :stroke="2.6" />Суммы в выбранной валюте ({{ state.currency }})</li>
          <li><AppIcon name="check" :size="18" :stroke="2.6" />Подскажем, где можно сэкономить</li>
        </ul>
      </div>
      <div class="form">
        <LeadForm
          type="configurator"
          :extra="extra"
          source="конфигуратор"
          submit-label="Получить спецификацию"
          hide-success
          @success="onSent"
        />
      </div>
    </template>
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

.sent {
  grid-column: 1 / -1;
  max-width: 560px;
  margin: 0 auto;
  text-align: center;
  padding: 12px 0;
}

.sent__icon {
  width: 72px;
  height: 72px;
  margin: 0 auto 18px;
  display: grid;
  place-items: center;
  border-radius: 50%;
  background: rgba(94, 224, 143, 0.14);
  color: var(--ok);
}

.tg {
  background: linear-gradient(135deg, #37aee2, #1e96c8);
  color: #fff;
  box-shadow: 0 10px 30px rgba(30, 150, 200, 0.35);
}

.small {
  margin: 16px 0 0;
  font-size: 14px;
  color: var(--muted);
}

@media (max-width: 860px) {
  .contact {
    grid-template-columns: 1fr;
  }

  h2 {
    font-size: 22px;
  }

  .tg {
    width: 100%;
  }
}
</style>
