<script setup>
import AppIcon from './AppIcon.vue';

const features = [
  { icon: 'bulb', title: 'Освещение', text: 'Выключатели и реле: свет по расписанию, по датчикам движения и освещённости, «Выключить всё» одной кнопкой.' },
  { icon: 'thermo', title: 'Отопление и климат', text: 'Своя температура в каждой комнате, тёплые полы, котёл, вентиляция. Тепло, когда вы дома, экономия — когда нет.', big: true },
  { icon: 'camera', title: 'Видеонаблюдение', text: 'До 16 камер в одном приложении, архив записей, фото тревожного события прямо в Telegram.', big: true },
  { icon: 'lock', title: 'Замок и доступ', text: 'Открыть дверь гостю или курьеру с телефона, видеть, закрыта ли дверь, получать уведомление о входе.' },
  { icon: 'drop', title: 'Защита от протечек', text: 'Датчики воды и краны с электроприводом: вода перекрывается сама за секунды.' },
  { icon: 'bolt', title: 'Учёт энергии', text: 'Сколько потребляет дом и отдельные приборы — графики и уведомления о перерасходе.' },
  { icon: 'flow', title: 'Сценарии без программиста', text: '«Ухожу», «Ночь», «Отпуск» и любые свои: «если… то…» с приоритетами и расписанием.' },
  { icon: 'send', title: 'Telegram-бот', text: 'Состояние дома, тревоги, фото с камер и команды — в привычном мессенджере, для всей семьи.' },
  { icon: 'chip', title: 'Промышленная надёжность', text: 'Поддержка Modbus TCP/RTU: подключаем профессиональное оборудование, а не только «умные лампочки».' },
];
</script>

<template>
  <section id="features" class="section">
    <div class="container">
      <div v-reveal class="section-head">
        <div class="eyebrow">Возможности</div>
        <h2 class="h2">Всё управление домом — <span class="grad-text">в одном месте</span></h2>
        <p class="lead">
          Подключаем только то, что нужно вам: можно начать со света и отопления, а камеры и замок добавить позже.
          Система растёт вместе с домом.
        </p>
      </div>

      <div class="grid">
        <article v-for="(f, i) in features" :key="f.title" v-reveal="(i % 3) * 80" class="card feat" :class="{ big: f.big }">
          <div class="feat__icon"><AppIcon :name="f.icon" :size="28" /></div>
          <h3>{{ f.title }}</h3>
          <p>{{ f.text }}</p>
        </article>
      </div>
    </div>
  </section>
</template>

<style scoped>
.grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 20px;
}

.feat {
  padding: 30px 28px;
  position: relative;
  overflow: hidden;
  transition: transform 0.25s, border-color 0.25s;
}

.feat::before {
  content: '';
  position: absolute;
  inset: auto -40% -60% auto;
  width: 220px;
  height: 220px;
  border-radius: 50%;
  background: radial-gradient(circle, rgba(255, 150, 60, 0.16), transparent 70%);
  opacity: 0;
  transition: opacity 0.3s;
}

.feat:hover {
  transform: translateY(-4px);
  border-color: rgba(255, 181, 71, 0.35);
}

.feat:hover::before {
  opacity: 1;
}

.feat.big {
  background: linear-gradient(160deg, rgba(255, 181, 71, 0.1), var(--surface) 60%);
  border-color: rgba(255, 181, 71, 0.2);
}

.feat__icon {
  width: 56px;
  height: 56px;
  border-radius: 16px;
  display: grid;
  place-items: center;
  background: rgba(255, 181, 71, 0.12);
  color: var(--accent);
  margin-bottom: 22px;
}

h3 {
  font-size: 21px;
  margin: 0 0 10px;
  letter-spacing: -0.01em;
}

p {
  margin: 0;
  color: var(--muted);
  font-size: 16px;
}

@media (max-width: 960px) {
  .grid {
    grid-template-columns: repeat(2, 1fr);
  }
}

@media (max-width: 600px) {
  .grid {
    grid-template-columns: 1fr;
    gap: 14px;
  }

  .feat {
    padding: 24px 20px;
  }
}
</style>
