<script setup>
import { ref, onMounted, onBeforeUnmount } from 'vue';
import AppIcon from './AppIcon.vue';
import { site } from '../config.js';
import { openLead } from '../store.js';

// Нижняя плашка на телефоне: появляется после первого экрана, прячется у финальной формы.
const visible = ref(false);
function onScroll() {
  const contact = document.getElementById('contact');
  const nearForm = contact && contact.getBoundingClientRect().top < window.innerHeight * 0.6;
  visible.value = window.scrollY > 600 && !nearForm;
}
onMounted(() => window.addEventListener('scroll', onScroll, { passive: true }));
onBeforeUnmount(() => window.removeEventListener('scroll', onScroll));
</script>

<template>
  <Transition name="bar">
    <div v-if="visible" class="bar">
      <a :href="site.phoneHref" class="call" aria-label="Позвонить"><AppIcon name="phone" :size="22" /></a>
      <button class="btn btn--primary" @click="openLead({ type: 'consultation', title: 'Бесплатная консультация', subtitle: site.offer, source: 'мобильная плашка' })">
        Бесплатная консультация
      </button>
    </div>
  </Transition>
</template>

<style scoped>
.bar {
  display: none;
}

@media (max-width: 760px) {
  .bar {
    position: fixed;
    left: 0;
    right: 0;
    bottom: 0;
    z-index: 40;
    display: flex;
    gap: 10px;
    padding: 10px 16px calc(10px + env(safe-area-inset-bottom));
    background: rgba(11, 15, 23, 0.92);
    backdrop-filter: blur(14px);
    border-top: 1px solid var(--line);
  }

  .btn {
    flex: 1;
    min-height: 52px;
  }

  .call {
    flex: none;
    width: 52px;
    height: 52px;
    border-radius: 14px;
    display: grid;
    place-items: center;
    border: 1px solid var(--line-2);
    color: var(--accent);
  }
}

.bar-enter-active,
.bar-leave-active {
  transition: transform 0.3s;
}

.bar-enter-from,
.bar-leave-to {
  transform: translateY(100%);
}
</style>
