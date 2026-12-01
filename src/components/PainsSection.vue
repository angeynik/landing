<script setup>
import AppIcon from './AppIcon.vue';

const items = [
  {
    icon: 'bulb',
    pain: 'Уже в машине вспомнили: «А утюг? А свет в детской?»',
    fix: 'Одна кнопка «Ухожу» в Telegram — и дом сам выключит свет, розетки и закроет дверь.',
  },
  {
    icon: 'drop',
    pain: 'Протечка у соседей снизу и ремонт за ваш счёт',
    fix: 'Датчик заметит воду за секунды, кран перекроется сам, а вы получите сообщение.',
  },
  {
    icon: 'thermo',
    pain: 'Отопление работает на полную, пока дома никого нет',
    fix: 'Климат по расписанию и по присутствию: тепло, когда вы дома, экономия — когда нет.',
  },
  {
    icon: 'eye',
    pain: 'В отъезде непонятно, что происходит дома и на участке',
    fix: 'Камеры, датчики двери и движения — всё на телефоне, фото тревоги приходит сразу.',
  },
];
</script>

<template>
  <section class="section">
    <div class="container">
      <div v-reveal class="section-head section-head--center">
        <div class="eyebrow">Знакомо?</div>
        <h2 class="h2">Обычный дом требует постоянного внимания</h2>
        <p class="lead">Умный дом берёт рутину и тревоги на себя. Вот что меняется в первый же день.</p>
      </div>

      <div class="grid">
        <article v-for="(it, i) in items" :key="it.pain" v-reveal="i * 80" class="card item">
          <div class="item__icon"><AppIcon :name="it.icon" :size="26" /></div>
          <p class="item__pain">{{ it.pain }}</p>
          <div class="item__fix">
            <span class="item__tag"><AppIcon name="check" :size="16" :stroke="2.6" />С a78.by</span>
            <p>{{ it.fix }}</p>
          </div>
        </article>
      </div>
    </div>
  </section>
</template>

<style scoped>
.grid {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 20px;
}

.item {
  padding: 28px 24px;
  display: flex;
  flex-direction: column;
  transition: transform 0.25s, border-color 0.25s;
}

.item:hover {
  transform: translateY(-4px);
  border-color: rgba(255, 181, 71, 0.35);
}

.item__icon {
  width: 52px;
  height: 52px;
  border-radius: 14px;
  display: grid;
  place-items: center;
  background: rgba(255, 93, 108, 0.1);
  color: var(--danger);
  margin-bottom: 20px;
}

.item__pain {
  font-size: 18px;
  font-weight: 700;
  line-height: 1.35;
  margin: 0 0 20px;
}

.item__fix {
  margin-top: auto;
  padding-top: 18px;
  border-top: 1px dashed var(--line-2);
}

.item__tag {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 13px;
  font-weight: 700;
  color: var(--ok);
  margin-bottom: 6px;
}

.item__fix p {
  margin: 0;
  color: var(--muted);
  font-size: 15px;
}

@media (max-width: 1024px) {
  .grid {
    grid-template-columns: repeat(2, 1fr);
  }
}

@media (max-width: 600px) {
  .grid {
    grid-template-columns: 1fr;
  }
}
</style>
