<script setup>
import { reactive, ref, computed, watch } from 'vue';
import AppIcon from './AppIcon.vue';
import LeadForm from './LeadForm.vue';
import { trackGoal } from '../composables/useLead.js';

const objectTypes = [
  { id: 'Квартира', icon: 'layers' },
  { id: 'Частный дом', icon: 'home' },
  { id: 'Коттедж / таунхаус', icon: 'door' },
  { id: 'Офис / коммерция', icon: 'clipboard' },
];
const featureList = [
  { id: 'Освещение', icon: 'bulb' },
  { id: 'Отопление и климат', icon: 'thermo' },
  { id: 'Видеонаблюдение', icon: 'camera' },
  { id: 'Замок и доступ', icon: 'lock' },
  { id: 'Защита от протечек', icon: 'drop' },
  { id: 'Шторы и ворота', icon: 'blinds' },
  { id: 'Учёт энергии', icon: 'bolt' },
  { id: 'Пока не знаю, нужен совет', icon: 'chat' },
];
const stages = [
  { id: 'Строительство', text: 'Можно заложить всё на этапе проекта' },
  { id: 'Черновой ремонт', text: 'Идеальный момент для проводки' },
  { id: 'Ремонт уже сделан', text: 'Беспроводные и накладные решения' },
  { id: 'Пока присматриваюсь', text: 'Расскажем, с чего начать' },
];

const answers = reactive({ objectType: '', area: 100, features: [], stage: '' });
const step = ref(0);
const total = 5;
const finished = ref(false);
const progress = computed(() => Math.round(((finished.value ? total : step.value) / total) * 100));

const canNext = computed(() => {
  if (step.value === 0) return !!answers.objectType;
  if (step.value === 2) return answers.features.length > 0;
  if (step.value === 3) return !!answers.stage;
  return true;
});

function next() {
  if (!canNext.value) return;
  if (step.value === 0) trackGoal('quiz_start');
  step.value = Math.min(step.value + 1, total - 1);
}
function back() {
  step.value = Math.max(step.value - 1, 0);
}
function pick(key, value) {
  answers[key] = value;
  // Автопереход только с того шага, где был клик: двойной клик не должен перескочить вопрос.
  const from = step.value;
  setTimeout(() => { if (step.value === from) next(); }, 220);
}
function toggleFeature(id) {
  const i = answers.features.indexOf(id);
  if (i >= 0) answers.features.splice(i, 1);
  else answers.features.push(id);
}

// Ответы сохраняются в браузере: из конфигуратора можно вернуться к квизу, ничего не потеряв,
// а конфигуратор берёт из них стартовый набор устройств.
const QUIZ_STORAGE = 'myhome_quiz';
try {
  const saved = JSON.parse(localStorage.getItem(QUIZ_STORAGE) || 'null');
  if (saved?.answers) {
    Object.assign(answers, {
      objectType: typeof saved.answers.objectType === 'string' ? saved.answers.objectType : '',
      area: Number(saved.answers.area) || 100,
      features: Array.isArray(saved.answers.features) ? saved.answers.features.filter((f) => typeof f === 'string') : [],
      stage: typeof saved.answers.stage === 'string' ? saved.answers.stage : '',
    });
    if (Number.isInteger(saved.step)) step.value = Math.min(Math.max(saved.step, 0), total - 1);
  }
} catch { /* хранилище недоступно */ }
watch([answers, step], () => {
  try { localStorage.setItem(QUIZ_STORAGE, JSON.stringify({ answers, step: step.value })); } catch { /* нет хранилища */ }
}, { deep: true });

const quizPayload = computed(() => ({ quiz: { ...answers, features: [...answers.features] } }));
</script>

<template>
  <section id="quiz" class="section">
    <div class="container quiz-wrap">
      <div v-reveal class="intro">
        <div class="eyebrow">Подберём за вас</div>
        <h2 class="h2">Не хотите разбираться <span class="grad-text">в устройствах?</span></h2>
        <p class="lead">
          Ответьте на 4 вопроса — меньше минуты. Инженер подберёт комплектацию под ваш объект и перезвонит с расчётом.
          Хотите собрать сами и сразу увидеть цену — <a class="conf-link" href="/configurator/">откройте конфигуратор</a>.
        </p>
        <ul class="gets">
          <li><AppIcon name="user" :size="22" />Инженер сам подберёт пакет и устройства</li>
          <li><AppIcon name="clipboard" :size="22" />Предварительная смета под ваш объект</li>
          <li><AppIcon name="chat" :size="22" />Ответы на вопросы без навязчивых продаж</li>
        </ul>
      </div>

      <div v-reveal="100" class="quiz card">
        <div class="quiz__top">
          <span>{{ finished ? 'Готово!' : step < total - 1 ? `Вопрос ${step + 1} из ${total - 1}` : 'Последний шаг' }}</span>
          <span>{{ progress }}%</span>
        </div>
        <div class="bar"><i :style="{ width: progress + '%' }" /></div>

        <Transition name="slide" mode="out-in">
          <div v-if="step === 0" key="0" class="q">
            <h3>Какой у вас объект?</h3>
            <div class="opts opts--2">
              <button
                v-for="o in objectTypes"
                :key="o.id"
                class="opt"
                :class="{ active: answers.objectType === o.id }"
                @click="pick('objectType', o.id)"
              >
                <AppIcon :name="o.icon" :size="26" />{{ o.id }}
              </button>
            </div>
          </div>

          <div v-else-if="step === 1" key="1" class="q">
            <h3>Площадь объекта</h3>
            <div class="area">
              <b>{{ answers.area >= 500 ? '500+' : answers.area }}</b> м²
            </div>
            <input
              v-model.number="answers.area"
              class="range"
              type="range"
              min="20"
              max="500"
              step="10"
              :style="{ '--p': ((answers.area - 20) / 480) * 100 + '%' }"
              aria-label="Площадь, м²"
            />
            <div class="range-legend"><span>20 м²</span><span>500+ м²</span></div>
          </div>

          <div v-else-if="step === 2" key="2" class="q">
            <h3>Что хотите автоматизировать?</h3>
            <p class="hint">Можно выбрать несколько</p>
            <div class="opts opts--2">
              <button
                v-for="f in featureList"
                :key="f.id"
                class="opt opt--sm"
                :class="{ active: answers.features.includes(f.id) }"
                :aria-pressed="answers.features.includes(f.id)"
                @click="toggleFeature(f.id)"
              >
                <AppIcon :name="answers.features.includes(f.id) ? 'check' : f.icon" :size="22" />{{ f.id }}
              </button>
            </div>
          </div>

          <div v-else-if="step === 3" key="3" class="q">
            <h3>На какой стадии объект?</h3>
            <div class="opts">
              <button
                v-for="s in stages"
                :key="s.id"
                class="opt opt--row"
                :class="{ active: answers.stage === s.id }"
                @click="pick('stage', s.id)"
              >
                <span class="radio" />
                <span><b>{{ s.id }}</b><small>{{ s.text }}</small></span>
              </button>
            </div>
          </div>

          <div v-else key="4" class="q">
            <template v-if="!finished">
              <h3>Куда отправить расчёт?</h3>
              <p class="hint">Инженер свяжется с вами и уточнит детали — смета бесплатна и ни к чему не обязывает.</p>
            </template>
            <LeadForm type="quiz" :extra="quizPayload" submit-label="Получить расчёт стоимости" source="квиз" @success="finished = true" />
          </div>
        </Transition>

        <a v-if="step >= 2" class="to-conf" href="/configurator/?from=quiz">
          <AppIcon name="layers" :size="20" />
          <span><b>Собрать подробную конфигурацию</b><small>Выберите устройства и функции — стоимость посчитается сразу. Ответы квиза сохранятся.</small></span>
          <AppIcon name="arrow" :size="18" :stroke="2.2" />
        </a>

        <div v-if="!finished" class="nav">
          <button v-if="step > 0" class="btn btn--ghost" @click="back">Назад</button>
          <button v-if="step < total - 1" class="btn btn--primary" :disabled="!canNext" @click="next">
            Далее <AppIcon name="arrow" :size="18" :stroke="2.2" />
          </button>
        </div>
      </div>
    </div>
  </section>
</template>

<style scoped>
.quiz-wrap {
  display: grid;
  grid-template-columns: 1fr 1.1fr;
  gap: 64px;
  align-items: center;
}

.gets {
  list-style: none;
  padding: 0;
  margin: 32px 0 0;
  display: grid;
  gap: 16px;
}

.gets li {
  display: flex;
  gap: 14px;
  align-items: center;
  font-weight: 600;
}

.gets svg {
  flex: none;
  color: var(--accent);
}

.quiz {
  padding: 32px;
  background: var(--card-grad);
  border-color: var(--line-2);
  box-shadow: var(--shadow);
  min-height: 520px;
  display: flex;
  flex-direction: column;
}

.quiz__top {
  display: flex;
  justify-content: space-between;
  font-size: 14px;
  font-weight: 700;
  color: var(--muted);
  margin-bottom: 10px;
}

.bar {
  height: 6px;
  border-radius: 6px;
  background: var(--fill-2);
  overflow: hidden;
  margin-bottom: 28px;
}

.bar i {
  display: block;
  height: 100%;
  background: var(--accent-grad);
  transition: width 0.4s ease;
}

.q {
  flex: 1;
}

h3 {
  font-size: 24px;
  margin: 0 0 18px;
  letter-spacing: -0.01em;
}

.hint {
  color: var(--muted);
  margin: -10px 0 18px;
  font-size: 15px;
}

.opts {
  display: grid;
  gap: 10px;
}

.opts--2 {
  grid-template-columns: 1fr 1fr;
}

.opt {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 12px;
  padding: 18px;
  border-radius: 16px;
  border: 1px solid var(--line-2);
  background: var(--fill);
  text-align: left;
  font-weight: 700;
  font-size: 16px;
  transition: all 0.15s;
}

.opt svg {
  color: var(--accent);
}

.opt:hover {
  border-color: rgba(255, 181, 71, 0.5);
  background: rgba(255, 181, 71, 0.05);
}

.opt.active {
  border-color: var(--accent);
  background: rgba(255, 181, 71, 0.12);
}

.opt--sm {
  flex-direction: row;
  align-items: center;
  padding: 14px 16px;
  font-size: 15px;
}

.opt--sm svg {
  flex: none;
}

.opt--row {
  flex-direction: row;
  align-items: center;
  gap: 14px;
}

.opt--row b {
  display: block;
}

.opt--row small {
  font-weight: 500;
  color: var(--muted);
  font-size: 14px;
}

.radio {
  flex: none;
  width: 22px;
  height: 22px;
  border-radius: 50%;
  border: 2px solid var(--line-2);
  position: relative;
}

.opt.active .radio {
  border-color: var(--accent);
}

.opt.active .radio::after {
  content: '';
  position: absolute;
  inset: 4px;
  border-radius: 50%;
  background: var(--accent);
}

.area {
  font-size: 20px;
  color: var(--muted);
  margin: 20px 0 18px;
  text-align: center;
}

.area b {
  font-size: 64px;
  color: var(--text);
  font-weight: 800;
  letter-spacing: -0.03em;
  font-variant-numeric: tabular-nums;
}

.range {
  -webkit-appearance: none;
  appearance: none;
  width: 100%;
  height: 10px;
  border-radius: 10px;
  background: linear-gradient(90deg, var(--accent) var(--p), var(--track) var(--p));
}

.range::-webkit-slider-thumb {
  -webkit-appearance: none;
  width: 30px;
  height: 30px;
  border-radius: 50%;
  background: #fff;
  border: 4px solid var(--accent-2);
  cursor: pointer;
}

.range::-moz-range-thumb {
  width: 24px;
  height: 24px;
  border-radius: 50%;
  background: #fff;
  border: 4px solid var(--accent-2);
  cursor: pointer;
}

.range-legend {
  display: flex;
  justify-content: space-between;
  margin-top: 10px;
  color: var(--dim);
  font-size: 14px;
}

.conf-link {
  color: var(--accent);
  font-weight: 700;
  text-decoration: underline;
  text-underline-offset: 3px;
}

.to-conf {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-top: 22px;
  padding: 14px 16px;
  border-radius: 16px;
  border: 1px dashed rgba(255, 181, 71, 0.55);
  background: rgba(255, 181, 71, 0.06);
  transition: background 0.15s;
}

.to-conf:hover {
  background: rgba(255, 181, 71, 0.12);
}

.to-conf > svg {
  flex: none;
  color: var(--accent);
}

.to-conf span {
  flex: 1;
}

.to-conf small {
  display: block;
  color: var(--muted);
  font-size: 13px;
  line-height: 1.4;
}

.nav {
  display: flex;
  justify-content: space-between;
  gap: 12px;
  margin-top: 28px;
}

.nav .btn--primary {
  margin-left: auto;
  min-width: 160px;
}

.slide-enter-active,
.slide-leave-active {
  transition: opacity 0.22s, transform 0.22s;
}

.slide-enter-from {
  opacity: 0;
  transform: translateX(24px);
}

.slide-leave-to {
  opacity: 0;
  transform: translateX(-24px);
}

@media (max-width: 960px) {
  .quiz-wrap {
    grid-template-columns: 1fr;
    gap: 36px;
  }
}

@media (max-width: 560px) {
  .quiz {
    padding: 22px 16px;
    min-height: 0;
  }

  .opts--2 {
    grid-template-columns: 1fr;
  }

  .opt:not(.opt--sm):not(.opt--row) {
    flex-direction: row;
    align-items: center;
  }

  h3 {
    font-size: 21px;
  }
}
</style>
