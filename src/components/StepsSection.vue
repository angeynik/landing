<script setup>
import AppIcon from './AppIcon.vue';
import { site } from '../config.js';
import { openLead } from '../store.js';

const steps = [
  { icon: 'chat', title: 'Заявка и консультация', text: `Перезваниваем за ${site.responseTime}, выясняем задачи и бюджет. Бесплатно и без обязательств.` },
  { icon: 'ruler', title: 'Выезд и проект', text: 'Инженер осматривает объект, предлагает решение и составляет прозрачную смету.' },
  { icon: 'tool', title: 'Монтаж и настройка', text: 'Устанавливаем оборудование аккуратно, на любой стадии ремонта. Настраиваем сценарии под вас.' },
  { icon: 'smile', title: 'Обучение и поддержка', text: 'Показываем всей семье, как пользоваться. Остаёмся на связи и дорабатываем по вашим пожеланиям.' },
];

const install = () => openLead({ type: 'install', title: 'Заявка на установку', subtitle: 'Согласуем удобное время выезда инженера', source: 'как работаем' });
</script>

<template>
  <section id="steps" class="section section--alt">
    <div class="container">
      <div v-reveal class="section-head section-head--center">
        <div class="eyebrow">Как мы работаем</div>
        <h2 class="h2">От заявки до умного дома — 4 шага</h2>
        <p class="lead">Вы не разбираетесь в протоколах и контроллерах — это наша работа.</p>
      </div>

      <div class="steps">
        <div v-for="(s, i) in steps" :key="s.title" v-reveal="i * 90" class="step">
          <div class="step__num">0{{ i + 1 }}</div>
          <div class="step__icon"><AppIcon :name="s.icon" :size="26" /></div>
          <h3>{{ s.title }}</h3>
          <p>{{ s.text }}</p>
        </div>
      </div>

      <div v-reveal class="cta">
        <button class="btn btn--primary btn--lg" @click="install">
          Оставить заявку на установку
          <AppIcon name="arrow" :size="20" :stroke="2.2" />
        </button>
      </div>
    </div>
  </section>
</template>

<style scoped>
.steps {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 20px;
  counter-reset: step;
}

.step {
  position: relative;
  padding: 30px 24px;
  border-radius: var(--radius);
  background: var(--surface);
  border: 1px solid var(--line);
}

.step:not(:last-child)::after {
  content: '';
  position: absolute;
  top: 58px;
  right: -21px;
  width: 22px;
  height: 2px;
  background: var(--line-2);
}

.step__num {
  position: absolute;
  top: 20px;
  right: 22px;
  font-size: 44px;
  font-weight: 800;
  line-height: 1;
  color: rgba(255, 255, 255, 0.05);
}

.step__icon {
  width: 56px;
  height: 56px;
  border-radius: 16px;
  display: grid;
  place-items: center;
  border: 1px solid rgba(255, 181, 71, 0.4);
  color: var(--accent);
  margin-bottom: 22px;
}

h3 {
  margin: 0 0 8px;
  font-size: 20px;
}

p {
  margin: 0;
  color: var(--muted);
  font-size: 15px;
}

.cta {
  margin-top: 48px;
  text-align: center;
}

@media (max-width: 1024px) {
  .steps {
    grid-template-columns: repeat(2, 1fr);
  }

  .step::after {
    display: none;
  }
}

@media (max-width: 600px) {
  .steps {
    grid-template-columns: 1fr;
    gap: 14px;
  }

  .cta .btn {
    width: 100%;
  }
}
</style>
