<script setup>
import { ref } from 'vue';
import AppIcon from './AppIcon.vue';
import { openLead } from '../store.js';

const faq = [
  {
    q: 'Можно ли установить умный дом, если ремонт уже сделан?',
    a: 'Да. Используем беспроводные датчики и модули, которые встают в существующие подрозетники и щиток без штробления стен. Если ремонт ещё впереди — заложим проводку сразу, это надёжнее и дешевле в будущем.',
  },
  {
    q: 'Что будет, если отключится интернет?',
    a: 'Дом продолжит работать: сервер стоит у вас, сценарии, датчики, свет и отопление управляются локально. Недоступны будут только удалённый доступ и сообщения в Telegram — они вернутся вместе с интернетом.',
  },
  {
    q: 'Есть ли абонентская плата?',
    a: 'Нет. Вы платите один раз за оборудование и работу. Система не привязана к платным облачным подпискам.',
  },
  {
    q: 'Насколько это безопасно? Не взломают ли мой дом?',
    a: 'Данные и видео хранятся у вас, а не в чужом облаке. Доступ — по логину и паролю с разными правами для членов семьи: например, ребёнок видит свет, но не управляет замком. Соединение защищено.',
  },
  {
    q: 'Сложно ли пользоваться? Справятся ли родители и дети?',
    a: 'Большая часть работает сама по сценариям. Для управления — понятное приложение и Telegram-бот с кнопками. После монтажа мы обучаем всю семью.',
  },
  {
    q: 'Можно начать с малого и расширить позже?',
    a: 'Конечно. Многие начинают со света, отопления и защиты от протечек, а камеры, замок и управление кондиционером добавляют позже. Система рассчитана на расширение без переделок.',
  },
  {
    q: 'Сколько стоит и от чего зависит цена?',
    a: 'Цена зависит от площади, количества комнат и выбранных функций. Пройдите короткий расчёт выше или оставьте заявку — инженер подготовит смету с вариантами под разный бюджет.',
  },
];
const open = ref(0);
const ask = () => openLead({ type: 'consultation', title: 'Задать вопрос инженеру', subtitle: 'Ответим на любые вопросы по вашему объекту', source: 'FAQ' });
</script>

<template>
  <section id="faq" class="section section--alt">
    <div class="container faq-wrap">
      <div v-reveal class="intro">
        <div class="eyebrow">Вопросы и ответы</div>
        <h2 class="h2">Отвечаем на частые вопросы</h2>
        <p class="lead">Не нашли ответ? Инженер проконсультирует бесплатно.</p>
        <button class="btn btn--ghost btn--lg ask" @click="ask">
          <AppIcon name="chat" :size="20" />Задать свой вопрос
        </button>
      </div>

      <div v-reveal="100" class="list">
        <div v-for="(f, i) in faq" :key="f.q" class="item" :class="{ open: open === i }">
          <h3>
            <button :id="`faq-q-${i}`" :aria-expanded="open === i" :aria-controls="`faq-a-${i}`" @click="open = open === i ? -1 : i">
              {{ f.q }}
              <span class="plus"><AppIcon name="plus" :size="20" :stroke="2.2" /></span>
            </button>
          </h3>
          <div :id="`faq-a-${i}`" class="answer" role="region" :aria-labelledby="`faq-q-${i}`">
            <div><p>{{ f.a }}</p></div>
          </div>
        </div>
      </div>
    </div>
  </section>
</template>

<style scoped>
.faq-wrap {
  display: grid;
  grid-template-columns: 0.8fr 1.2fr;
  gap: 64px;
  align-items: start;
}

.intro {
  position: sticky;
  top: 110px;
}

.ask {
  margin-top: 28px;
}

.list {
  display: grid;
  gap: 12px;
}

.item {
  border-radius: 18px;
  background: var(--surface);
  border: 1px solid var(--line);
  transition: border-color 0.2s;
}

.item.open {
  border-color: rgba(255, 181, 71, 0.35);
}

h3 {
  margin: 0;
}

h3 button {
  width: 100%;
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 16px;
  padding: 22px 24px;
  border: 0;
  background: none;
  text-align: left;
  font-size: 18px;
  font-weight: 700;
  line-height: 1.35;
}

.plus {
  flex: none;
  width: 36px;
  height: 36px;
  border-radius: 50%;
  display: grid;
  place-items: center;
  background: var(--fill-2);
  transition: transform 0.25s, background 0.25s, color 0.25s;
}

.open .plus {
  transform: rotate(45deg);
  background: var(--accent);
  color: var(--on-accent);
}

.answer {
  display: grid;
  grid-template-rows: 0fr;
  transition: grid-template-rows 0.3s ease;
}

.open .answer {
  grid-template-rows: 1fr;
}

.answer > div {
  overflow: hidden;
}

.answer p {
  margin: 0;
  padding: 0 24px 22px;
  color: var(--muted);
}

@media (max-width: 960px) {
  .faq-wrap {
    grid-template-columns: 1fr;
    gap: 32px;
  }

  .intro {
    position: static;
  }
}

@media (max-width: 560px) {
  h3 button {
    font-size: 16px;
    padding: 18px 16px;
  }

  .answer p {
    padding: 0 16px 18px;
  }

  .ask {
    width: 100%;
  }
}
</style>
