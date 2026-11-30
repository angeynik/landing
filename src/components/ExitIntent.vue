<script setup>
import { onMounted, onBeforeUnmount } from 'vue';
import { openLead, leadModal } from '../store.js';
import { wasLeadSent, trackGoal } from '../composables/useLead.js';

// Компьютер: если человек ведёт курсор к закрытию вкладки — один раз за сессию
// предлагаем перезвонить. Не раньше чем через 20 секунд и не после отправленной заявки.
const KEY = 'myhome_exit_shown';
const startedAt = Date.now();

function shown() {
  try { return sessionStorage.getItem(KEY) === '1'; } catch { return false; }
}

function onLeave(e) {
  if (e.clientY > 0 || e.relatedTarget) return;
  if (Date.now() - startedAt < 20000 || leadModal.open || shown() || wasLeadSent()) return;
  try { sessionStorage.setItem(KEY, '1'); } catch { /* нет хранилища */ }
  trackGoal('exit_intent');
  openLead({
    type: 'callback',
    title: 'Остались вопросы?',
    subtitle: 'Оставьте номер — инженер перезвонит в удобное время и бесплатно подскажет, с чего начать.',
    source: 'окно при уходе',
  });
}

onMounted(() => {
  if (window.matchMedia('(pointer: fine)').matches) document.documentElement.addEventListener('mouseleave', onLeave);
});
onBeforeUnmount(() => document.documentElement.removeEventListener('mouseleave', onLeave));
</script>

<template>
  <span hidden />
</template>
