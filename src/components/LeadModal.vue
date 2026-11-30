<script setup>
import { ref, watch, nextTick, onBeforeUnmount } from 'vue';
import AppIcon from './AppIcon.vue';
import LeadForm from './LeadForm.vue';
import { leadModal, closeLead } from '../store.js';

const box = ref(null);
const openCount = ref(0);
let lastFocus = null;

function onKey(e) {
  if (e.key === 'Escape') closeLead();
  if (e.key === 'Tab' && box.value) {
    const items = box.value.querySelectorAll('button, input, textarea, a[href]');
    const visible = [...items].filter((el) => el.offsetParent !== null && el.tabIndex !== -1);
    if (!visible.length) return;
    const first = visible[0];
    const last = visible[visible.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  }
}

watch(() => leadModal.open, async (open) => {
  if (open) {
    openCount.value += 1;
    lastFocus = document.activeElement;
    document.documentElement.style.overflow = 'hidden';
    document.addEventListener('keydown', onKey);
    await nextTick();
    box.value?.querySelector('input:not(.hp)')?.focus();
  } else {
    document.documentElement.style.overflow = '';
    document.removeEventListener('keydown', onKey);
    lastFocus?.focus?.();
  }
});

onBeforeUnmount(() => {
  document.removeEventListener('keydown', onKey);
  document.documentElement.style.overflow = '';
});
</script>

<template>
  <Teleport to="body">
    <Transition name="modal">
      <div v-if="leadModal.open" class="overlay" @click.self="closeLead">
        <div ref="box" class="modal" role="dialog" aria-modal="true" aria-labelledby="lead-modal-title">
          <button class="close" aria-label="Закрыть" @click="closeLead"><AppIcon name="close" :size="22" /></button>
          <h2 id="lead-modal-title">{{ leadModal.title }}</h2>
          <p v-if="leadModal.subtitle" class="sub">{{ leadModal.subtitle }}</p>
          <LeadForm
            :key="openCount"
            :type="leadModal.type"
            :source="leadModal.source"
            :submit-label="leadModal.type === 'install' ? 'Оставить заявку' : leadModal.type === 'callback' ? 'Жду звонка' : 'Получить консультацию'"
          />
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<style scoped>
.overlay {
  position: fixed;
  inset: 0;
  z-index: 100;
  display: grid;
  place-items: center;
  padding: 16px;
  background: rgba(5, 8, 13, 0.75);
  backdrop-filter: blur(6px);
  overflow-y: auto;
}

.modal {
  position: relative;
  width: 100%;
  max-width: 480px;
  padding: 36px 32px 30px;
  border-radius: 26px;
  background: linear-gradient(160deg, #1c2434, #141a27);
  border: 1px solid var(--line-2);
  box-shadow: var(--shadow);
}

.close {
  position: absolute;
  top: 14px;
  right: 14px;
  width: 40px;
  height: 40px;
  border-radius: 12px;
  border: 0;
  background: rgba(255, 255, 255, 0.06);
  display: grid;
  place-items: center;
}

.close:hover {
  background: rgba(255, 255, 255, 0.12);
}

h2 {
  margin: 0 40px 8px 0;
  font-size: 26px;
  line-height: 1.2;
  letter-spacing: -0.01em;
}

.sub {
  margin: 0 0 24px;
  color: var(--muted);
}

h2 + :deep(.lead-form) {
  margin-top: 22px;
}

.modal-enter-active,
.modal-leave-active {
  transition: opacity 0.25s;
}

.modal-enter-active .modal,
.modal-leave-active .modal {
  transition: transform 0.3s cubic-bezier(0.2, 0.8, 0.2, 1);
}

.modal-enter-from,
.modal-leave-to {
  opacity: 0;
}

.modal-enter-from .modal {
  transform: translateY(24px) scale(0.97);
}

@media (max-width: 560px) {
  .modal {
    padding: 28px 18px 22px;
  }

  h2 {
    font-size: 22px;
  }
}
</style>
