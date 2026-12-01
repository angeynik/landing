<script setup>
import AppIcon from './AppIcon.vue';

const rows = [
  { q: 'Работа без интернета', us: 'Да — сервер стоит у вас дома', them: 'Чаще всего нет — всё через облако производителя' },
  { q: 'Абонентская плата', us: 'Нет', them: 'Часто платные подписки' },
  { q: 'Где хранятся данные и записи камер', us: 'У вас, под вашим контролем', them: 'На чужих серверах' },
  { q: 'Оборудование', us: 'Профессиональное, Modbus TCP/RTU, любые бренды', them: 'Только «свои» устройства' },
  { q: 'Сценарии под ваш образ жизни', us: 'Настраивает инженер под вас', them: 'Шаблоны «как у всех»' },
  { q: 'Управление', us: 'Приложение + Telegram для всей семьи с правами доступа', them: 'Отдельное приложение на каждый бренд' },
  { q: 'Поддержка', us: 'Локальный инженер, выезд на объект', them: 'Чат-бот и форум' },
];
</script>

<template>
  <section id="compare" class="section">
    <div class="container">
      <div v-reveal class="section-head section-head--center">
        <div class="eyebrow">Почему a78.by</div>
        <h2 class="h2">Не очередная «умная розетка», а&nbsp;инженерная система</h2>
        <p class="lead">Сравните с готовыми наборами «из коробки», которые продают в магазинах электроники.</p>
      </div>

      <div v-reveal class="table card" role="table" aria-label="Сравнение">
        <div class="tr th" role="row">
          <div role="columnheader" />
          <div role="columnheader" class="us-col"><span class="brand">a78.by</span></div>
          <div role="columnheader">Коробочные решения</div>
        </div>
        <div v-for="r in rows" :key="r.q" class="tr" role="row">
          <div role="rowheader" class="q">{{ r.q }}</div>
          <div role="cell" class="us-col yes"><AppIcon name="check" :size="20" :stroke="2.6" />{{ r.us }}</div>
          <div role="cell" class="no"><AppIcon name="close" :size="18" :stroke="2.2" />{{ r.them }}</div>
        </div>
      </div>
    </div>
  </section>
</template>

<style scoped>
.table {
  overflow: hidden;
}

.tr {
  display: grid;
  grid-template-columns: 1.1fr 1.3fr 1fr;
  border-bottom: 1px solid var(--line);
}

.tr:last-child {
  border-bottom: 0;
}

.tr > div {
  padding: 18px 22px;
  display: flex;
  align-items: center;
  gap: 10px;
}

.th > div {
  font-weight: 700;
  color: var(--muted);
  font-size: 15px;
}

.brand {
  font-size: 18px;
  font-weight: 800;
  color: var(--accent);
}

.q {
  font-weight: 700;
}

.us-col {
  background: rgba(255, 181, 71, 0.06);
}

.yes svg {
  color: var(--ok);
  flex: none;
}

.no {
  color: var(--dim);
}

.no svg {
  color: var(--dim);
  flex: none;
}

@media (max-width: 860px) {
  .th {
    display: none;
  }

  .tr {
    grid-template-columns: 1fr;
    padding: 6px 0;
  }

  .tr > div {
    padding: 6px 18px;
  }

  .q {
    padding-top: 14px !important;
  }

  .us-col {
    background: none;
  }

  .yes::after {
    content: '';
  }

  .no {
    padding-bottom: 14px !important;
    font-size: 15px;
  }
}
</style>
