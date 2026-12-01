<script setup>
import { reactive, ref, computed, onBeforeUnmount } from 'vue';
import AppIcon from './AppIcon.vue';
import { openLead } from '../store.js';
import { trackGoal } from '../composables/useLead.js';

// Упрощённая модель дома для демонстрации — в реальной системе это данные с контроллеров.
// Показываем функции пакетов Базовый и Оптима: отопление, кондиционер (ИК), замок, охрана, камера, протечка.
const rooms = reactive([
  { id: 'living', name: 'Гостиная', ac: true, temp: 22 },
  { id: 'kitchen', name: 'Кухня', ac: false, temp: 22 },
  { id: 'bedroom', name: 'Спальня', ac: false, temp: 20 },
  { id: 'kids', name: 'Детская', ac: false, temp: 21 },
]);
const home = reactive({ locked: false, guard: false, valveOpen: true, leak: false });
const activeRoom = ref('living');
const room = computed(() => rooms.find((r) => r.id === activeRoom.value));
const acOn = computed(() => rooms.filter((r) => r.ac).length);
const avgTemp = computed(() => (rooms.reduce((s, r) => s + r.temp, 0) / rooms.length).toFixed(1));
const activeScene = ref('');
const interactions = ref(0);

const feed = ref([{ id: 0, icon: 'home', text: 'Система на связи. Всё в порядке', tone: 'ok', time: now() }]);
let feedId = 1;
function now() {
  return new Date().toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' });
}
function push(text, icon = 'bell', tone = 'ok', photo = false) {
  feed.value.unshift({ id: feedId++, icon, text, tone, photo, time: now() });
  feed.value = feed.value.slice(0, 4);
}
function touch() {
  interactions.value += 1;
  if (interactions.value === 1) trackGoal('demo_interaction');
}

const scenes = [
  { id: 'leave', icon: 'door', label: 'Ухожу' },
  { id: 'home', icon: 'home', label: 'Я дома' },
  { id: 'night', icon: 'moon', label: 'Ночь' },
  { id: 'morning', icon: 'sun', label: 'Утро' },
];

function runScene(id) {
  touch();
  activeScene.value = id;
  if (id === 'leave') {
    rooms.forEach((r) => { r.ac = false; r.temp = 18; });
    Object.assign(home, { locked: true, guard: true });
    push('Сценарий «Ухожу»: свет и кондиционеры выключены, дверь заперта, охрана включена, отопление — эконом 18°', 'lock', 'ok');
  } else if (id === 'home') {
    rooms.forEach((r) => { r.temp = 22; });
    rooms[0].ac = true;
    Object.assign(home, { locked: false, guard: false });
    push('С возвращением! Охрана снята, в гостиной работает кондиционер, во всех комнатах 22°', 'home', 'warm');
  } else if (id === 'night') {
    rooms.forEach((r) => { r.ac = false; r.temp = r.id === 'bedroom' || r.id === 'kids' ? 20 : 19; });
    Object.assign(home, { locked: true, guard: true });
    push('Спокойной ночи: свет выключен, дверь заперта, охрана включена, в спальнях 20°', 'moon', 'cool');
  } else if (id === 'morning') {
    rooms.forEach((r) => { r.temp = 22; });
    Object.assign(home, { guard: false });
    push('Доброе утро! Охрана снята, комнаты прогреты до 22°, на кухне включён свет', 'sun', 'warm');
  }
}

let leakTimer;
function simulateLeak() {
  touch();
  if (home.leak) return;
  home.leak = true;
  push('ТРЕВОГА: протечка в ванной!', 'drop', 'danger');
  leakTimer = setTimeout(() => {
    home.valveOpen = false;
    push('Кран воды перекрыт автоматически. Ущерба нет', 'check', 'ok');
  }, 1200);
}
function resetLeak() {
  touch();
  Object.assign(home, { leak: false, valveOpen: true });
  push('Протечка устранена, вода снова подана', 'drop', 'cool');
}
onBeforeUnmount(() => clearTimeout(leakTimer));

function toggleAc(r) {
  touch();
  activeScene.value = '';
  r.ac = !r.ac;
  push(`${r.name}: кондиционер ${r.ac ? `включён, охлаждение до ${r.temp}°` : 'выключен'}`, 'fan', r.ac ? 'cool' : 'ok');
}
function snapshot() {
  touch();
  push('Снимок с камеры «Двор»', 'camera', 'cool', true);
}
function toggleLock() {
  touch();
  home.locked = !home.locked;
  push(home.locked ? 'Входная дверь заперта' : 'Входная дверь открыта из приложения', home.locked ? 'lock' : 'unlock', home.locked ? 'ok' : 'warm');
}

const wantThis = () => openLead({
  type: 'consultation',
  title: 'Хочу такой же дом',
  subtitle: 'Инженер расскажет, какие сценарии подойдут именно вам, и подготовит смету',
  source: 'демо-панель',
});
</script>

<template>
  <section id="demo" class="section section--alt">
    <div class="container">
      <div v-reveal class="section-head section-head--center">
        <div class="eyebrow">Попробуйте сами</div>
        <h2 class="h2">Управляйте домом прямо сейчас</h2>
        <p class="lead">
          Это живая демонстрация. Нажмите на сценарий, включите кондиционер, запросите снимок с камеры
          или устройте «протечку» — и посмотрите, как дом реагирует и что приходит вам в Telegram.
        </p>
      </div>

      <div v-reveal class="demo">
        <!-- панель управления -->
        <div class="dash card">
          <div class="dash__head">
            <div>
              <div class="dash__title">Мой дом</div>
              <div class="dash__sub">
                <span class="pulse-dot" :class="{ alarm: home.leak }" />
                {{ home.leak ? 'Тревога: протечка' : home.guard ? 'Под охраной' : 'Все дома' }}
              </div>
            </div>
            <div class="dash__stats">
              <div><small>Средняя t°</small><b>{{ avgTemp }}°</b></div>
              <div><small>Кондиционеры</small><b>{{ acOn }}/{{ rooms.length }}</b></div>
            </div>
          </div>

          <div class="scenes">
            <button
              v-for="s in scenes"
              :key="s.id"
              class="scene"
              :class="{ active: activeScene === s.id }"
              @click="runScene(s.id)"
            >
              <AppIcon :name="s.icon" :size="22" />
              {{ s.label }}
            </button>
          </div>

          <div class="rooms">
            <div class="rooms__tabs" role="tablist">
              <button
                v-for="r in rooms"
                :key="r.id"
                role="tab"
                :aria-selected="activeRoom === r.id"
                :class="{ active: activeRoom === r.id }"
                @click="activeRoom = r.id"
              >
                <span class="dot" :class="{ on: r.ac }" />{{ r.name }}
              </button>
            </div>

            <div class="room">
              <div class="ctrl">
                <div class="ctrl__label">
                  <AppIcon name="fan" :class="{ glow: room.ac, spin: room.ac }" />
                  <div><b>Кондиционер</b><small>{{ room.ac ? `Охлаждение до ${room.temp}° · ИК-модуль` : 'Выключен' }}</small></div>
                </div>
                <button class="switch" :class="{ on: room.ac }" role="switch" :aria-checked="room.ac" :aria-label="`Кондиционер: ${room.name}`" @click="toggleAc(room)" />
              </div>

              <div class="ctrl">
                <div class="ctrl__label">
                  <AppIcon name="thermo" />
                  <div><b>Отопление</b><small>Терморегулятор держит температуру</small></div>
                </div>
                <div class="stepper">
                  <button aria-label="Холоднее" @click="touch(); room.temp = Math.max(16, room.temp - 1)">−</button>
                  <span>{{ room.temp }}°</span>
                  <button aria-label="Теплее" @click="touch(); room.temp = Math.min(28, room.temp + 1)">+</button>
                </div>
              </div>
            </div>
          </div>

          <div class="devices">
            <button class="dev" :class="{ ok: home.locked }" @click="toggleLock">
              <AppIcon :name="home.locked ? 'lock' : 'unlock'" />
              <span><b>Дверь</b><small>{{ home.locked ? 'Заперта' : 'Открыта' }}</small></span>
            </button>
            <button class="dev" :class="{ ok: home.guard }" @click="touch(); home.guard = !home.guard; push(home.guard ? 'Охрана включена' : 'Охрана снята', 'shield', home.guard ? 'ok' : 'warm')">
              <AppIcon name="shield" />
              <span><b>Охрана</b><small>{{ home.guard ? 'Включена' : 'Снята' }}</small></span>
            </button>
            <button class="dev ok" @click="snapshot">
              <AppIcon name="camera" />
              <span><b>Камера</b><small>Нажмите: снимок в Telegram</small></span>
            </button>
            <button class="dev" :class="{ alarm: home.leak, ok: !home.leak }" @click="home.leak ? resetLeak() : simulateLeak()">
              <AppIcon name="drop" />
              <span>
                <b>{{ home.leak ? 'Протечка!' : 'Вода' }}</b>
                <small>{{ home.leak ? (home.valveOpen ? 'Перекрываем…' : 'Кран закрыт · сбросить') : 'Нажмите: «протечка»' }}</small>
              </span>
            </button>
          </div>
        </div>

        <!-- телефон с уведомлениями -->
        <div class="phone force-dark">
          <div class="phone__notch" />
          <div class="phone__head">
            <div class="phone__avatar"><AppIcon name="home" :size="18" :stroke="2.2" /></div>
            <div><b>MyHome бот</b><small>бот · онлайн</small></div>
          </div>
          <TransitionGroup name="msg" tag="div" class="phone__feed">
            <div v-for="m in feed" :key="m.id" class="msg" :class="'msg--' + m.tone">
              <AppIcon :name="m.icon" :size="18" />
              <p>
                {{ m.text }}
                <span v-if="m.photo" class="msg__photo" aria-hidden="true"><i>LIVE · Двор</i></span>
                <small>{{ m.time }}</small>
              </p>
            </div>
          </TransitionGroup>
          <div class="phone__bar">
            <span>/info</span><span>/alarm</span><span>/photo</span>
          </div>
        </div>
      </div>

      <div v-reveal class="demo__cta">
        <p>Понравилось? Настроим такие же сценарии под ваш дом и ваш распорядок.</p>
        <button class="btn btn--primary btn--lg" @click="wantThis">
          Хочу такой же дом
          <AppIcon name="arrow" :size="20" :stroke="2.2" />
        </button>
      </div>
    </div>
  </section>
</template>

<style scoped>
.demo {
  display: grid;
  grid-template-columns: 1fr 340px;
  gap: 32px;
  align-items: start;
}

.dash {
  padding: 28px;
  background: var(--card-grad);
}

.dash__head {
  display: flex;
  justify-content: space-between;
  gap: 16px;
  margin-bottom: 22px;
}

.dash__title {
  font-size: 22px;
  font-weight: 800;
}

.dash__sub {
  display: flex;
  align-items: center;
  gap: 8px;
  color: var(--muted);
  font-size: 14px;
}

.pulse-dot.alarm {
  background: var(--danger);
  animation: none;
  box-shadow: 0 0 12px var(--danger);
}

.dash__stats {
  display: flex;
  gap: 24px;
  text-align: right;
}

.dash__stats small {
  display: block;
  color: var(--dim);
  font-size: 12px;
}

.dash__stats b {
  font-size: 20px;
  font-variant-numeric: tabular-nums;
}

.scenes {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 10px;
  margin-bottom: 20px;
}

.scene {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 6px;
  padding: 14px 8px;
  border-radius: 16px;
  border: 1px solid var(--line-2);
  background: var(--fill);
  font-weight: 700;
  font-size: 15px;
  transition: all 0.2s;
}

.scene:hover {
  border-color: rgba(255, 181, 71, 0.5);
}

.scene.active {
  background: var(--accent-grad);
  color: var(--on-accent);
  border-color: transparent;
  box-shadow: var(--glow);
}

.rooms {
  border: 1px solid var(--line);
  border-radius: 18px;
  padding: 6px;
  margin-bottom: 20px;
}

.rooms__tabs {
  display: flex;
  gap: 4px;
  overflow-x: auto;
  scrollbar-width: none;
}

.rooms__tabs button {
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  padding: 10px 12px;
  border: 0;
  border-radius: 12px;
  background: transparent;
  color: var(--muted);
  font-weight: 600;
  font-size: 15px;
  white-space: nowrap;
}

.rooms__tabs button.active {
  background: var(--fill-2);
  color: var(--text);
}

.dot {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: var(--dim);
}

.dot.on {
  background: var(--accent);
  box-shadow: 0 0 8px var(--accent);
}

.room {
  padding: 18px 14px 10px;
  display: grid;
  gap: 16px;
}

.ctrl {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 12px;
}

.ctrl__label {
  display: flex;
  align-items: center;
  gap: 14px;
  color: var(--muted);
}

.ctrl__label b {
  display: block;
  color: var(--text);
}

.ctrl__label small {
  font-size: 13px;
}

.glow {
  color: var(--accent);
  filter: drop-shadow(0 0 8px rgba(255, 181, 71, 0.8));
}

.switch {
  position: relative;
  width: 56px;
  height: 32px;
  border-radius: 999px;
  border: 0;
  background: var(--track);
  flex: none;
  transition: background 0.2s;
}

.switch::after {
  content: '';
  position: absolute;
  top: 4px;
  left: 4px;
  width: 24px;
  height: 24px;
  border-radius: 50%;
  background: #fff;
  transition: transform 0.2s;
}

.switch.on {
  background: var(--accent-2);
}

.switch.on::after {
  transform: translateX(24px);
}

.spin {
  animation: spin 3s linear infinite;
}

@keyframes spin {
  to { transform: rotate(360deg); }
}

.stepper {
  display: flex;
  align-items: center;
  gap: 4px;
  background: var(--fill-2);
  border-radius: 12px;
  padding: 4px;
}

.stepper button {
  width: 36px;
  height: 36px;
  border: 0;
  border-radius: 9px;
  background: var(--fill-2);
  font-size: 20px;
  font-weight: 700;
}

.stepper span {
  min-width: 44px;
  text-align: center;
  font-weight: 800;
  font-size: 18px;
  font-variant-numeric: tabular-nums;
}

.devices {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 10px;
}

.dev {
  display: flex;
  flex-direction: column;
  gap: 10px;
  padding: 14px;
  border-radius: 16px;
  border: 1px solid var(--line);
  background: var(--fill);
  text-align: left;
  color: var(--muted);
  transition: all 0.2s;
}

.dev b {
  display: block;
  color: var(--text);
  font-size: 15px;
}

.dev small {
  font-size: 12px;
  line-height: 1.3;
  display: block;
}

.dev.ok svg {
  color: var(--ok);
}

.dev.alarm {
  border-color: var(--danger);
  background: rgba(255, 93, 108, 0.12);
  animation: shake 0.5s;
}

.dev.alarm svg {
  color: var(--danger);
}

@keyframes shake {
  25% { transform: translateX(-4px); }
  75% { transform: translateX(4px); }
}

/* телефон */
.phone {
  position: sticky;
  top: 100px;
  border-radius: 40px;
  padding: 14px;
  background: #05070b;
  border: 1px solid var(--line-2);
  box-shadow: var(--shadow);
  min-height: 560px;
  display: flex;
  flex-direction: column;
}

.phone__notch {
  width: 110px;
  height: 26px;
  margin: 0 auto 10px;
  border-radius: 20px;
  background: #000;
  border: 1px solid #111;
}

.phone__head {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 10px 12px 14px;
  border-bottom: 1px solid var(--line);
}

.phone__head b {
  display: block;
  font-size: 15px;
}

.phone__head small {
  color: var(--cool);
  font-size: 12px;
}

.phone__avatar {
  width: 38px;
  height: 38px;
  border-radius: 50%;
  background: var(--accent-grad);
  color: var(--on-accent);
  display: grid;
  place-items: center;
}

.phone__feed {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 10px;
  padding: 14px 6px;
  position: relative;
}

.msg {
  display: flex;
  gap: 10px;
  align-items: flex-start;
  padding: 12px;
  border-radius: 16px 16px 16px 4px;
  background: #1a2130;
  font-size: 14px;
  line-height: 1.4;
}

.msg svg {
  flex: none;
  margin-top: 1px;
}

.msg p {
  margin: 0;
}

.msg small {
  display: block;
  text-align: right;
  font-size: 11px;
  color: var(--dim);
  margin-top: 4px;
}

.msg__photo {
  position: relative;
  display: block;
  height: 110px;
  margin: 8px 0 2px;
  border-radius: 10px;
  overflow: hidden;
  background:
    linear-gradient(180deg, rgba(0, 0, 0, 0) 40%, rgba(0, 0, 0, 0.5)),
    radial-gradient(90px 40px at 70% 80%, #2d3a2c, transparent),
    linear-gradient(170deg, #2b3a52 0%, #1d2836 55%, #233024 56%, #1a2419 100%);
}

.msg__photo::before {
  content: '';
  position: absolute;
  left: 22%;
  bottom: 22%;
  width: 30%;
  height: 46%;
  background: #141c28;
  clip-path: polygon(0 35%, 50% 0, 100% 35%, 100% 100%, 0 100%);
}

.msg__photo i {
  position: absolute;
  top: 6px;
  left: 8px;
  font-style: normal;
  font-size: 10px;
  font-weight: 700;
  padding: 2px 6px;
  border-radius: 4px;
  background: rgba(0, 0, 0, 0.55);
  color: #fff;
}

.msg--ok svg { color: var(--ok); }
.msg--warm svg { color: var(--accent); }
.msg--cool svg { color: var(--cool); }

.msg--danger {
  background: rgba(255, 93, 108, 0.16);
  border: 1px solid rgba(255, 93, 108, 0.4);
}

.msg--danger svg { color: var(--danger); }

.msg-enter-active {
  transition: all 0.4s cubic-bezier(0.2, 0.8, 0.2, 1);
}

.msg-leave-active {
  transition: opacity 0.2s;
  position: absolute;
}

.msg-move {
  transition: transform 0.4s;
}

.msg-enter-from {
  opacity: 0;
  transform: translateY(-16px) scale(0.96);
}

.msg-leave-to {
  opacity: 0;
}

.phone__bar {
  display: flex;
  gap: 6px;
  padding: 10px 4px 4px;
  border-top: 1px solid var(--line);
}

.phone__bar span {
  flex: 1;
  text-align: center;
  padding: 8px 0;
  border-radius: 10px;
  background: var(--fill-2);
  font-size: 13px;
  color: var(--cool);
}

.demo__cta {
  margin-top: 56px;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 24px;
  flex-wrap: wrap;
  text-align: center;
}

.demo__cta p {
  margin: 0;
  font-size: 18px;
  font-weight: 600;
  color: var(--muted);
}

@media (max-width: 1024px) {
  .demo {
    grid-template-columns: 1fr;
  }

  .phone {
    position: static;
    min-height: 0;
    max-width: 400px;
    width: 100%;
    margin: 0 auto;
  }

  .phone__feed {
    min-height: 320px;
  }
}

@media (max-width: 640px) {
  .dash {
    padding: 18px 14px;
  }

  .dash__head {
    flex-direction: column;
  }

  .dash__stats {
    text-align: left;
  }

  .scenes,
  .devices {
    grid-template-columns: repeat(2, 1fr);
  }

  .rooms__tabs button {
    flex: none;
  }

  .demo__cta .btn {
    width: 100%;
  }
}
</style>
