<script setup>
import AppIcon from './AppIcon.vue';

const day = [
  { time: '06:45', icon: 'sun', title: 'Мягкое пробуждение', text: 'Отопление выходит на дневной режим, в ванной уже тепло, на кухне включается свет.' },
  { time: '08:30', icon: 'door', title: 'Вы уходите', text: 'Одно нажатие — выключен свет и розетки, заперта дверь, отопление в режиме эконом.' },
  { time: '13:10', icon: 'drop', title: 'Протечка под мойкой', text: 'Кран перекрыт за секунды. Вы получили сообщение, соседи даже не узнали.' },
  { time: '16:20', icon: 'camera', title: 'Курьер у калитки', text: 'Фото в Telegram, калитку открываете с телефона прямо с работы.' },
  { time: '18:00', icon: 'thermo', title: 'Дорога домой', text: 'Дом заранее прогревается до 22°, к приезду горит свет у входа.' },
  { time: '23:00', icon: 'moon', title: 'Спокойной ночи', text: 'Везде гаснет свет, включается охрана, ночью — неяркая подсветка по движению.' },
];
</script>

<template>
  <section class="section section--alt">
    <div class="container">
      <div v-reveal class="section-head section-head--center">
        <div class="eyebrow">Один день</div>
        <h2 class="h2">Как это выглядит в жизни</h2>
        <p class="lead">Вы занимаетесь своими делами, а дом подстраивается под вас сам.</p>
      </div>

      <ol class="line">
        <li v-for="(d, i) in day" :key="d.time" v-reveal="i * 60" class="step">
          <div class="step__time">{{ d.time }}</div>
          <div class="step__dot"><AppIcon :name="d.icon" :size="22" /></div>
          <div class="step__body">
            <h3>{{ d.title }}</h3>
            <p>{{ d.text }}</p>
          </div>
        </li>
      </ol>
    </div>
  </section>
</template>

<style scoped>
.line {
  list-style: none;
  padding: 0;
  margin: 0 auto;
  max-width: 860px;
  position: relative;
}

.line::before {
  content: '';
  position: absolute;
  left: 127px;
  top: 20px;
  bottom: 20px;
  width: 2px;
  background: linear-gradient(to bottom, var(--accent), var(--cool) 50%, #6c63ff);
  opacity: 0.4;
}

.step {
  display: grid;
  grid-template-columns: 90px 72px 1fr;
  align-items: start;
  gap: 0 4px;
  padding: 14px 0;
}

.step__time {
  font-size: 22px;
  font-weight: 800;
  font-variant-numeric: tabular-nums;
  color: var(--muted);
  padding-top: 10px;
  text-align: right;
  padding-right: 10px;
}

.step__dot {
  position: relative;
  z-index: 1;
  width: 52px;
  height: 52px;
  margin: 0 auto;
  border-radius: 50%;
  display: grid;
  place-items: center;
  background: var(--surface-2);
  border: 1px solid var(--line-2);
  color: var(--accent);
}

.step__body {
  padding: 18px 22px;
  border-radius: var(--radius);
  background: var(--surface);
  border: 1px solid var(--line);
}

h3 {
  margin: 0 0 4px;
  font-size: 19px;
}

p {
  margin: 0;
  color: var(--muted);
}

@media (max-width: 640px) {
  .line::before {
    left: 25px;
  }

  .step {
    grid-template-columns: 52px 1fr;
    gap: 6px 14px;
  }

  .step__time {
    grid-column: 2;
    grid-row: 1;
    text-align: left;
    padding: 0;
    font-size: 16px;
    color: var(--accent);
  }

  .step__dot {
    grid-column: 1;
    grid-row: 1 / span 2;
  }

  .step__body {
    grid-column: 2;
    padding: 14px 16px;
  }
}
</style>
