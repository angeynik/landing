<script setup>
import { ref, watch, nextTick } from 'vue';
import AppIcon from '../../components/AppIcon.vue';
import { state, steps, goStep } from '../store.js';

const list = ref(null);
// На телефоне шаги прокручиваются горизонтально: держим текущий в поле зрения.
watch(() => state.step, async () => {
  await nextTick();
  list.value?.querySelector('[aria-current="step"]')?.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
});
</script>

<template>
  <nav class="steps" aria-label="Шаги конфигуратора">
    <ol ref="list">
      <li v-for="(s, i) in steps" :key="s.id">
        <button
          :class="{ active: i === state.step, done: i < state.step }"
          :aria-current="i === state.step ? 'step' : undefined"
          @click="goStep(i)"
        >
          <span class="num">
            <AppIcon v-if="i < state.step" name="check" :size="14" :stroke="3" />
            <template v-else>{{ i + 1 }}</template>
          </span>
          {{ s.title }}
        </button>
      </li>
    </ol>
  </nav>
</template>

<style scoped>
.steps {
  margin-bottom: 20px;
}

ol {
  list-style: none;
  margin: 0;
  padding: 4px;
  display: flex;
  gap: 4px;
  overflow-x: auto;
  scrollbar-width: none;
  border-radius: 16px;
  background: var(--surface);
  border: 1px solid var(--line);
}

ol::-webkit-scrollbar {
  display: none;
}

li {
  flex: 1 0 auto;
}

button {
  width: 100%;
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
  font-size: 14px;
  white-space: nowrap;
  transition: background 0.15s, color 0.15s;
}

button:hover {
  color: var(--text);
}

button.active {
  background: var(--fill-2);
  color: var(--text);
}

.num {
  width: 24px;
  height: 24px;
  border-radius: 50%;
  display: grid;
  place-items: center;
  font-size: 12px;
  font-weight: 800;
  border: 1.5px solid var(--line-3);
  flex: none;
}

.active .num {
  background: var(--accent-grad);
  border-color: transparent;
  color: var(--on-accent);
}

.done .num {
  border-color: var(--ok);
  color: var(--ok);
}
</style>
