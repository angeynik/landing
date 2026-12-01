<script setup>
import { reactive, ref, computed } from 'vue';
import AppIcon from './AppIcon.vue';
import { formatPhone, isValidPhone } from '../utils/phone.js';
import { sendLead } from '../composables/useLead.js';
import { site } from '../config.js';

const props = defineProps({
  type: { type: String, default: 'consultation' },
  extra: { type: Object, default: () => ({}) },
  submitLabel: { type: String, default: 'Получить консультацию' },
  showComment: { type: Boolean, default: false },
  source: { type: String, default: '' },
  // true — родитель сам показывает экран «спасибо» (получает ответ сервера в событии success)
  hideSuccess: { type: Boolean, default: false },
});
const emit = defineEmits(['success']);

const uid = Math.random().toString(36).slice(2, 8);
const form = reactive({ name: '', phone: '', contact: 'call', comment: '', website: '' });
const touched = ref(false);
const sending = ref(false);
const done = ref(false);
const serverError = ref('');

const contacts = [
  { id: 'call', label: 'Звонок' },
  { id: 'telegram', label: 'Telegram' },
  { id: 'viber', label: 'Viber' },
  { id: 'whatsapp', label: 'WhatsApp' },
];

const phoneError = computed(() => (touched.value && !isValidPhone(form.phone) ? 'Введите номер полностью' : ''));

function onPhoneInput(e) {
  form.phone = formatPhone(e.target.value);
  e.target.value = form.phone;
}

function onPhoneFocus() {
  if (!form.phone) form.phone = '+375 (';
}

// Пустую заготовку «+375 (» убираем и не ругаемся, если человек просто прошёл мимо поля.
function onPhoneBlur() {
  if (form.phone.replace(/\D/g, '').length <= 3) form.phone = '';
  else touched.value = true;
}

async function submit() {
  touched.value = true;
  serverError.value = '';
  if (!isValidPhone(form.phone)) return;
  sending.value = true;
  try {
    const data = await sendLead({
      type: props.type,
      name: form.name,
      phone: form.phone,
      contact: form.contact,
      comment: [props.source && `Источник: ${props.source}`, form.comment].filter(Boolean).join('. '),
      website: form.website,
      consent: true,
      ...props.extra,
    });
    done.value = true;
    emit('success', data);
  } catch (err) {
    serverError.value = err.message;
  } finally {
    sending.value = false;
  }
}
</script>

<template>
  <div class="lead-form">
    <div v-if="done && !hideSuccess" class="done" role="status">
      <div class="done__icon"><AppIcon name="check" :size="34" :stroke="2.4" /></div>
      <h3>Заявка принята!</h3>
      <p>
        Инженер свяжется с вами в течение <b>{{ site.responseTime }}</b> в рабочее время
        ({{ site.workHours }}). Не хотите ждать — позвоните:
        <a :href="site.phoneHref">{{ site.phone }}</a>
      </p>
    </div>

    <form v-else-if="!done" novalidate @submit.prevent="submit">
      <div class="field">
        <label :for="`n-${uid}`">Как к вам обращаться</label>
        <input :id="`n-${uid}`" v-model="form.name" type="text" autocomplete="name" placeholder="Имя" maxlength="80" />
      </div>

      <div class="field" :class="{ 'has-error': phoneError }">
        <label :for="`p-${uid}`">Телефон <span class="req">*</span></label>
        <input
          :id="`p-${uid}`"
          :value="form.phone"
          type="tel"
          inputmode="tel"
          autocomplete="tel"
          placeholder="+375 (29) 123-45-67"
          :aria-invalid="!!phoneError"
          @input="onPhoneInput"
          @focus="onPhoneFocus"
          @blur="onPhoneBlur"
        />
        <span v-if="phoneError" class="err">{{ phoneError }}</span>
      </div>

      <fieldset class="field">
        <legend>Как удобнее связаться</legend>
        <div class="chips">
          <label v-for="c in contacts" :key="c.id" class="chip" :class="{ active: form.contact === c.id }">
            <input v-model="form.contact" type="radio" :value="c.id" class="sr-only" />
            {{ c.label }}
          </label>
        </div>
      </fieldset>

      <div v-if="showComment" class="field">
        <label :for="`c-${uid}`">Комментарий</label>
        <textarea
          :id="`c-${uid}`"
          v-model="form.comment"
          rows="3"
          maxlength="1000"
          placeholder="Например: дом 150 м², идёт ремонт, интересуют свет и отопление"
        />
      </div>

      <!-- ловушка для ботов -->
      <input v-model="form.website" class="hp" type="text" name="website" tabindex="-1" autocomplete="off" aria-hidden="true" />

      <button class="btn btn--primary btn--lg btn--block" type="submit" :disabled="sending">
        <span v-if="sending" class="spinner" aria-hidden="true" />
        {{ sending ? 'Отправляем…' : submitLabel }}
        <AppIcon v-if="!sending" name="arrow" :size="20" :stroke="2.2" />
      </button>

      <p v-if="serverError" class="server-err" role="alert">{{ serverError }}</p>

      <p class="note">
        <AppIcon name="shield" :size="16" />
        <span>
          Перезвоним за {{ site.responseTime }}. Без спама и навязчивых продаж.
          Нажимая кнопку, вы соглашаетесь с <a href="/privacy.html" target="_blank">политикой обработки данных</a>.
        </span>
      </p>
    </form>
  </div>
</template>

<style scoped>
form {
  display: grid;
  gap: 16px;
}

.field {
  display: grid;
  gap: 6px;
  border: 0;
  padding: 0;
  margin: 0;
  min-width: 0;
}

label,
legend {
  font-size: 14px;
  font-weight: 600;
  color: var(--muted);
  padding: 0;
}

.req {
  color: var(--accent);
}

input,
textarea {
  width: 100%;
  padding: 15px 16px;
  border-radius: var(--radius-sm);
  border: 1px solid var(--line-2);
  background: var(--fill);
  font-size: 17px;
  transition: border-color 0.2s, background 0.2s;
  resize: vertical;
}

input::placeholder,
textarea::placeholder {
  color: var(--dim);
}

input:focus,
textarea:focus {
  outline: none;
  border-color: var(--accent);
  background: rgba(255, 181, 71, 0.06);
}

.has-error input {
  border-color: var(--danger);
}

.err,
.server-err {
  color: var(--danger);
  font-size: 14px;
  margin: 0;
}

.chips {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.chip {
  padding: 9px 16px;
  border-radius: 999px;
  border: 1px solid var(--line-2);
  color: var(--text);
  font-size: 15px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.15s;
}

.chip:hover {
  border-color: var(--line-3);
}

.chip.active {
  border-color: var(--accent);
  background: rgba(255, 181, 71, 0.12);
  color: var(--accent);
}

.chip:has(input:focus-visible) {
  outline: 2px solid var(--accent);
  outline-offset: 2px;
}

.hp {
  position: absolute;
  left: -9999px;
  width: 1px;
  height: 1px;
  opacity: 0;
}

.note {
  display: flex;
  gap: 8px;
  align-items: flex-start;
  font-size: 13px;
  line-height: 1.5;
  color: var(--dim);
  margin: 0;
}

.note svg {
  flex: none;
  margin-top: 2px;
  color: var(--ok);
}

.note a {
  text-decoration: underline;
}

.spinner {
  width: 18px;
  height: 18px;
  border: 2px solid rgba(0, 0, 0, 0.25);
  border-top-color: var(--on-accent);
  border-radius: 50%;
  animation: spin 0.8s linear infinite;
}

@keyframes spin {
  to { transform: rotate(360deg); }
}

.done {
  text-align: center;
  padding: 24px 8px;
}

.done__icon {
  width: 72px;
  height: 72px;
  margin: 0 auto 18px;
  display: grid;
  place-items: center;
  border-radius: 50%;
  background: rgba(94, 224, 143, 0.14);
  color: var(--ok);
}

.done h3 {
  font-size: 26px;
  margin: 0 0 10px;
}

.done p {
  color: var(--muted);
  margin: 0;
}

.done a {
  color: var(--accent);
  font-weight: 700;
  white-space: nowrap;
}
</style>
