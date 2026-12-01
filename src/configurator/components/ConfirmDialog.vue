<script setup>
import { ref, watch, nextTick, onBeforeUnmount } from 'vue';
import AppIcon from '../../components/AppIcon.vue';
import { state, closeDialog, confirmDialog } from '../store.js';
import { formatMoney } from '../money.js';

const okBtn = ref(null);

function onKey(e) {
  if (e.key === 'Escape') closeDialog();
}

watch(() => !!state.dialog, async (open) => {
  if (open) {
    document.addEventListener('keydown', onKey);
    await nextTick();
    okBtn.value?.focus();
  } else {
    document.removeEventListener('keydown', onKey);
  }
});
onBeforeUnmount(() => document.removeEventListener('keydown', onKey));
</script>

<template>
  <Teleport to="body">
    <Transition name="dlg">
      <div v-if="state.dialog" class="overlay" @click.self="closeDialog">
        <div class="dialog" role="alertdialog" aria-modal="true" aria-labelledby="dlg-title" aria-describedby="dlg-text">
          <div class="icon"><AppIcon name="layers" :size="26" /></div>
          <h2 id="dlg-title">{{ state.dialog.title }}</h2>
          <p id="dlg-text">{{ state.dialog.text }}</p>
          <ul v-if="state.dialog.items?.length">
            <li v-for="it in state.dialog.items" :key="it">{{ it }}</li>
          </ul>
          <div class="preview">
            <template v-if="state.dialog.preview">
              Итог: {{ formatMoney(state.dialog.preview.from, state.catalog.currency.base) }}
              <AppIcon name="arrow" :size="16" :stroke="2.2" />
              <b>{{ state.dialog.preview.isFrom ? 'от ' : '' }}{{ formatMoney(state.dialog.preview.to, state.catalog.currency.base) }}</b>
            </template>
            <span v-else class="muted">Пересчитываем стоимость…</span>
          </div>
          <div class="actions">
            <button class="btn btn--ghost" @click="closeDialog">Отмена</button>
            <button ref="okBtn" class="btn btn--primary" @click="confirmDialog">{{ state.dialog.confirmLabel }}</button>
          </div>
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
  background: var(--overlay);
  backdrop-filter: blur(6px);
}

.dialog {
  width: 100%;
  max-width: 480px;
  padding: 30px 28px 24px;
  border-radius: 24px;
  background: var(--card-grad);
  border: 1px solid var(--line-2);
  box-shadow: var(--shadow);
}

.icon {
  width: 52px;
  height: 52px;
  border-radius: 15px;
  display: grid;
  place-items: center;
  background: rgba(255, 181, 71, 0.14);
  color: var(--accent);
  margin-bottom: 16px;
}

h2 {
  margin: 0 0 8px;
  font-size: 22px;
  line-height: 1.25;
}

p {
  margin: 0;
  color: var(--muted);
}

ul {
  margin: 12px 0 0;
  padding-left: 20px;
  display: grid;
  gap: 4px;
  font-size: 15px;
}

.preview {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
  margin-top: 18px;
  padding: 12px 14px;
  border-radius: 12px;
  background: var(--fill-2);
  font-variant-numeric: tabular-nums;
}

.muted {
  color: var(--muted);
}

.actions {
  display: flex;
  justify-content: flex-end;
  gap: 10px;
  margin-top: 22px;
}

.dlg-enter-active,
.dlg-leave-active {
  transition: opacity 0.2s;
}

.dlg-enter-from,
.dlg-leave-to {
  opacity: 0;
}

@media (max-width: 520px) {
  .actions {
    flex-direction: column-reverse;
  }

  .actions .btn {
    width: 100%;
  }
}
</style>
