<script setup>
import { ref, onMounted, onBeforeUnmount } from 'vue';
import AppIcon from './AppIcon.vue';
import { site } from '../config.js';
import { openLead } from '../store.js';

const notes = [
  { icon: 'lock', text: 'Входная дверь закрыта, охрана включена', tone: 'ok' },
  { icon: 'drop', text: 'Протечка в ванной! Кран перекрыт автоматически', tone: 'danger' },
  { icon: 'thermo', text: 'Дом прогреется до 22° к вашему приезду', tone: 'warm' },
  { icon: 'camera', text: 'Движение у калитки — фото отправлено', tone: 'cool' },
];
const idx = ref(0);
let timer;
onMounted(() => { timer = setInterval(() => { idx.value = (idx.value + 1) % notes.length; }, 3200); });
onBeforeUnmount(() => clearInterval(timer));

const consult = () => openLead({ type: 'consultation', title: 'Бесплатная консультация', subtitle: site.offer, source: 'первый экран' });
</script>

<template>
  <section id="top" class="hero">
    <div class="hero__bg" aria-hidden="true" />
    <div class="container hero__in">
      <div class="hero__text">
        <div class="badge">
          <span class="pulse-dot" />
          Умный дом под ключ · {{ site.city }}
        </div>
        <h1>
          Дом, который <span class="grad-text">сам позаботится</span> о&nbsp;себе и&nbsp;о&nbsp;вас
        </h1>
        <p class="hero__sub">
          Свет, отопление, камеры, замок и датчики протечки — в одном приложении и в Telegram.
          Работает даже без интернета, без облаков и абонентской платы.
        </p>

        <div class="hero__cta">
          <a href="#quiz" class="btn btn--primary btn--lg">
            Рассчитать стоимость за 1 минуту
            <AppIcon name="arrow" :size="20" :stroke="2.2" />
          </a>
          <button class="btn btn--ghost btn--lg" @click="consult">Бесплатная консультация</button>
        </div>

        <ul class="hero__trust">
          <li><AppIcon name="wifiOff" :size="20" />Работает без интернета</li>
          <li><AppIcon name="wallet" :size="20" />Без абонплаты</li>
          <li><AppIcon name="send" :size="20" />Управление из Telegram</li>
        </ul>
      </div>

      <div class="hero__visual" aria-hidden="true">
        <div class="panel">
          <div class="panel__top">
            <div>
              <div class="panel__title">Мой дом</div>
              <div class="panel__status"><span class="pulse-dot" />Всё в порядке</div>
            </div>
            <div class="panel__temp">22.5°</div>
          </div>

          <div class="tiles">
            <div class="tile tile--on"><AppIcon name="bulb" /><b>Свет</b><small>3 из 8 включено</small></div>
            <div class="tile tile--on"><AppIcon name="thermo" /><b>Отопление</b><small>Комфорт · 22°</small></div>
            <div class="tile tile--lock"><AppIcon name="lock" /><b>Дверь</b><small>Закрыта</small></div>
            <div class="tile"><AppIcon name="drop" /><b>Протечки</b><small>Сухо</small></div>
          </div>

          <div class="cam">
            <div class="cam__scan" />
            <span class="cam__live"><i />LIVE · Двор</span>
            <span class="cam__time">Камера 1 из 4</span>
          </div>

          <div class="energy">
            <span>Энергия сегодня</span>
            <div class="bars">
              <i v-for="(h, i) in [40, 55, 30, 70, 50, 85, 60, 45, 65, 35, 50, 75]" :key="i" :style="{ height: h + '%' }" />
            </div>
          </div>
        </div>

        <Transition name="note" mode="out-in">
          <div :key="idx" class="note" :class="'note--' + notes[idx].tone">
            <span class="note__icon"><AppIcon :name="notes[idx].icon" :size="20" /></span>
            <div>
              <small>Telegram · MyHome бот · сейчас</small>
              <p>{{ notes[idx].text }}</p>
            </div>
          </div>
        </Transition>
      </div>
    </div>
  </section>
</template>

<style scoped>
.hero {
  position: relative;
  padding: 150px 0 100px;
  overflow: hidden;
}

.hero__bg {
  position: absolute;
  inset: 0;
  background:
    radial-gradient(600px 400px at 78% 30%, rgba(255, 150, 60, 0.18), transparent 70%),
    radial-gradient(500px 400px at 10% 80%, rgba(79, 209, 197, 0.1), transparent 70%),
    linear-gradient(rgba(255, 255, 255, 0.025) 1px, transparent 1px) 0 0 / 56px 56px,
    linear-gradient(90deg, rgba(255, 255, 255, 0.025) 1px, transparent 1px) 0 0 / 56px 56px;
  mask-image: linear-gradient(to bottom, #000 60%, transparent);
}

.hero__in {
  position: relative;
  display: grid;
  grid-template-columns: 1.15fr 1fr;
  gap: 64px;
  align-items: center;
}

.badge {
  display: inline-flex;
  align-items: center;
  gap: 10px;
  padding: 8px 16px;
  border-radius: 999px;
  border: 1px solid var(--line-2);
  background: rgba(255, 255, 255, 0.04);
  font-size: 14px;
  font-weight: 600;
  color: var(--muted);
  margin-bottom: 26px;
}

h1 {
  font-size: clamp(38px, 5.6vw, 68px);
  line-height: 1.04;
  letter-spacing: -0.03em;
  font-weight: 800;
  margin: 0 0 24px;
  text-wrap: balance;
}

.hero__sub {
  font-size: clamp(17px, 1.7vw, 20px);
  color: var(--muted);
  margin: 0 0 36px;
  max-width: 580px;
}

.hero__cta {
  display: flex;
  flex-wrap: wrap;
  gap: 14px;
  margin-bottom: 36px;
}

.hero__trust {
  list-style: none;
  padding: 0;
  margin: 0;
  display: flex;
  flex-wrap: wrap;
  gap: 12px 28px;
  color: var(--muted);
  font-size: 15px;
  font-weight: 600;
}

.hero__trust li {
  display: flex;
  align-items: center;
  gap: 8px;
}

.hero__trust svg {
  color: var(--accent);
}

/* --- визуал --- */
.hero__visual {
  position: relative;
}

.panel {
  position: relative;
  padding: 24px;
  border-radius: 28px;
  background: linear-gradient(160deg, rgba(30, 38, 54, 0.92), rgba(18, 23, 34, 0.92));
  border: 1px solid var(--line-2);
  box-shadow: var(--shadow), inset 0 1px 0 rgba(255, 255, 255, 0.06);
  transform: perspective(1400px) rotateY(-8deg) rotateX(3deg);
  animation: float 7s ease-in-out infinite;
}

@keyframes float {
  50% { transform: perspective(1400px) rotateY(-6deg) rotateX(2deg) translateY(-10px); }
}

.panel__top {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  margin-bottom: 20px;
}

.panel__title {
  font-size: 20px;
  font-weight: 800;
}

.panel__status {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 14px;
  color: var(--ok);
}

.panel__temp {
  font-size: 40px;
  font-weight: 300;
  letter-spacing: -0.03em;
}

.tiles {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 12px;
  margin-bottom: 14px;
}

.tile {
  padding: 14px;
  border-radius: 16px;
  background: rgba(255, 255, 255, 0.04);
  border: 1px solid var(--line);
  display: grid;
  gap: 2px;
  color: var(--muted);
}

.tile b {
  color: var(--text);
  font-size: 15px;
  margin-top: 8px;
}

.tile small {
  font-size: 13px;
}

.tile--on {
  background: rgba(255, 181, 71, 0.1);
  border-color: rgba(255, 181, 71, 0.3);
}

.tile--on svg {
  color: var(--accent);
  filter: drop-shadow(0 0 8px rgba(255, 181, 71, 0.6));
}

.tile--lock svg {
  color: var(--ok);
}

.cam {
  position: relative;
  height: 130px;
  border-radius: 16px;
  overflow: hidden;
  margin-bottom: 14px;
  background:
    linear-gradient(180deg, rgba(0, 0, 0, 0) 40%, rgba(0, 0, 0, 0.55)),
    radial-gradient(120px 60px at 70% 75%, #2d3a2c, transparent),
    linear-gradient(170deg, #2b3a52 0%, #1d2836 55%, #233024 56%, #1a2419 100%);
}

.cam::before {
  content: '';
  position: absolute;
  left: 18%;
  bottom: 22%;
  width: 34%;
  height: 46%;
  background: #141c28;
  clip-path: polygon(0 35%, 50% 0, 100% 35%, 100% 100%, 0 100%);
  box-shadow: inset 0 0 0 1px rgba(255, 255, 255, 0.05);
}

.cam::after {
  content: '';
  position: absolute;
  left: 31%;
  bottom: 30%;
  width: 6%;
  height: 10%;
  background: #ffcf7a;
  box-shadow: 30px 0 0 #ffcf7a, 0 0 18px #ffb547;
  opacity: 0.85;
}

.cam__scan {
  position: absolute;
  inset: 0;
  background: repeating-linear-gradient(0deg, rgba(255, 255, 255, 0.025) 0 1px, transparent 1px 3px);
}

.cam__live {
  position: absolute;
  top: 10px;
  left: 12px;
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 12px;
  font-weight: 700;
  padding: 3px 8px;
  border-radius: 6px;
  background: rgba(0, 0, 0, 0.5);
}

.cam__live i {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: var(--danger);
  animation: blink 1.2s infinite;
}

@keyframes blink {
  50% { opacity: 0.2; }
}

.cam__time {
  position: absolute;
  bottom: 10px;
  right: 12px;
  font-size: 12px;
  color: rgba(255, 255, 255, 0.7);
}

.energy {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 16px;
  font-size: 13px;
  color: var(--muted);
}

.bars {
  display: flex;
  align-items: flex-end;
  gap: 4px;
  height: 36px;
}

.bars i {
  width: 8px;
  border-radius: 3px;
  background: linear-gradient(to top, rgba(79, 209, 197, 0.35), var(--cool));
}

.note {
  position: absolute;
  left: -40px;
  bottom: -34px;
  width: min(340px, 90%);
  display: flex;
  gap: 12px;
  align-items: center;
  padding: 14px 16px;
  border-radius: 18px;
  background: rgba(22, 28, 40, 0.96);
  border: 1px solid var(--line-2);
  box-shadow: var(--shadow);
  backdrop-filter: blur(10px);
}

.note small {
  display: block;
  font-size: 12px;
  color: var(--dim);
}

.note p {
  margin: 0;
  font-size: 14px;
  font-weight: 600;
  line-height: 1.35;
}

.note__icon {
  flex: none;
  width: 40px;
  height: 40px;
  border-radius: 12px;
  display: grid;
  place-items: center;
}

.note--ok .note__icon { background: rgba(94, 224, 143, 0.15); color: var(--ok); }
.note--danger .note__icon { background: rgba(255, 93, 108, 0.15); color: var(--danger); }
.note--warm .note__icon { background: rgba(255, 181, 71, 0.15); color: var(--accent); }
.note--cool .note__icon { background: rgba(79, 209, 197, 0.15); color: var(--cool); }

.note-enter-active,
.note-leave-active {
  transition: opacity 0.35s, transform 0.35s;
}

.note-enter-from {
  opacity: 0;
  transform: translateY(12px);
}

.note-leave-to {
  opacity: 0;
  transform: translateY(-8px);
}

@media (max-width: 960px) {
  .hero {
    padding: 112px 0 90px;
  }

  .hero__in {
    grid-template-columns: 1fr;
    gap: 56px;
  }

  .panel {
    transform: none;
    animation: none;
    max-width: 480px;
    margin: 0 auto;
  }

  .note {
    left: 50%;
    transform: translateX(-50%);
    bottom: -40px;
  }

  .note-enter-from,
  .note-leave-to {
    transform: translateX(-50%);
  }
}

@media (max-width: 560px) {
  .hero__cta .btn {
    width: 100%;
  }

  .panel {
    padding: 18px;
  }
}
</style>
