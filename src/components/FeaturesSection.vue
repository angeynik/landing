<script setup>
import { ref, computed, onMounted } from 'vue';
import AppIcon from './AppIcon.vue';
import { loadCatalog } from '../composables/useCatalog.js';
import { sortedPackages, limitOf, minPackageForFunction, getPackage } from '../configurator/rules.js';

// Что можно подключить. Метка «с пакета …» считается из каталога конфигуратора:
// для группы устройств — первый пакет с ненулевым лимитом, для функции — первый пакет, где она есть.
const items = [
  { icon: 'eye', title: 'Датчики', text: 'Движение, двери и окна, протечка, дым, температура, влажность, освещённость.', group: 'sensors' },
  { icon: 'switch', title: 'Выключатели и реле', text: 'Свет и любые приборы — по расписанию, по датчикам, одной кнопкой.', group: 'switches' },
  { icon: 'thermo', title: 'Отопление', text: 'Терморегуляторы радиаторов и тёплых полов, режимы «Дома», «Эконом», «Отпуск».', group: 'thermostats' },
  { icon: 'bell', title: 'Уведомления и веб-приложение', text: 'Все события в приложении и в Telegram, управление домом из браузера.', fn: 'notify' },
  { icon: 'send', title: 'Управление из Telegram', text: 'Кнопки и команды в боте для всей семьи.', fn: 'tg_control' },
  { icon: 'camera', title: 'Видеокамеры', text: 'Снимки по запросу и при тревоге — в приложении и в Telegram.', group: 'cameras' },
  { icon: 'tv', title: 'Кондиционер и ТВ', text: 'ИК-модули: кондиционер, телевизор, мультимедиа — с телефона и по сценариям.', group: 'ir' },
  { icon: 'lock', title: 'Электронный замок', text: 'Открыть дверь гостю или курьеру удалённо, журнал входа.', group: 'locks' },
  { icon: 'valve', title: 'Автоперекрытие воды', text: 'Краны с электроприводом закрываются сами по сигналу датчика.', group: 'valves' },
  { icon: 'bolt', title: 'Энергия и аналитика', text: 'Счётчики электроэнергии, графики потребления, отчёты по температурам и уведомлениям.', group: 'energy' },
  { icon: 'mic', title: 'Голос и настенный экран', text: 'Голосовой ассистент и HMI-панель на стене.', group: 'hmi' },
  { icon: 'blinds', title: 'Шторы и особые задачи', text: 'Приводы штор, полив, сауна, ворота — под ваш проект.', group: 'curtains' },
];

const catalog = ref(null);
onMounted(async () => {
  try { catalog.value = await loadCatalog(); } catch { /* метки просто не покажутся */ }
});

const withPkg = computed(() => items.map((it) => {
  const c = catalog.value;
  if (!c) return { ...it, pkg: null };
  const pkgId = it.fn
    ? minPackageForFunction(c, it.fn)
    : sortedPackages(c).find((p) => limitOf(c, p.id, it.group) > 0)?.id;
  return { ...it, pkg: pkgId ? getPackage(c, pkgId) : null };
}));
</script>

<template>
  <section id="features" class="section">
    <div class="container">
      <div v-reveal class="section-head">
        <div class="eyebrow">Что можно подключить</div>
        <h2 class="h2">Начните с базового — <span class="grad-text">добавляйте по мере надобности</span></h2>
        <p class="lead">
          Метка показывает, с какого пакета доступна возможность. Система расширяется без переделок:
          новые устройства подключаются к той же системе.
        </p>
      </div>

      <div class="grid">
        <article v-for="(f, i) in withPkg" :key="f.title" v-reveal="(i % 4) * 60" class="card feat">
          <div class="feat__top">
            <span class="feat__icon"><AppIcon :name="f.icon" :size="24" /></span>
            <span v-if="f.pkg" class="badge" :class="'lvl' + f.pkg.level">{{ f.pkg.level === 1 ? 'Базовый' : `с пакета «${f.pkg.name}»` }}</span>
          </div>
          <h3>{{ f.title }}</h3>
          <p>{{ f.text }}</p>
        </article>
      </div>

      <div v-reveal class="cta">
        <a href="/configurator/" class="btn btn--primary btn--lg">
          Собрать свою систему
          <AppIcon name="arrow" :size="20" :stroke="2.2" />
        </a>
        <span>Выберите устройства — стоимость посчитается сразу</span>
      </div>
    </div>
  </section>
</template>

<style scoped>
.grid {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 16px;
}

.feat {
  padding: 22px 20px;
  transition: transform 0.25s, border-color 0.25s;
}

.feat:hover {
  transform: translateY(-3px);
  border-color: rgba(255, 181, 71, 0.35);
}

.feat__top {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 8px;
  margin-bottom: 16px;
}

.feat__icon {
  width: 46px;
  height: 46px;
  border-radius: 13px;
  display: grid;
  place-items: center;
  background: rgba(255, 181, 71, 0.12);
  color: var(--accent);
  flex: none;
}

.badge {
  padding: 4px 10px;
  border-radius: 999px;
  font-size: 12px;
  font-weight: 700;
  white-space: nowrap;
  background: var(--fill-2);
  color: var(--muted);
}

.badge.lvl1 {
  background: rgba(94, 224, 143, 0.14);
  color: var(--ok);
}

.badge.lvl2 {
  background: rgba(79, 209, 197, 0.14);
  color: var(--cool);
}

.badge.lvl3 {
  background: rgba(255, 181, 71, 0.16);
  color: var(--accent);
}

h3 {
  font-size: 18px;
  margin: 0 0 6px;
  letter-spacing: -0.01em;
}

p {
  margin: 0;
  color: var(--muted);
  font-size: 15px;
  line-height: 1.5;
}

.cta {
  margin-top: 40px;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-wrap: wrap;
  gap: 14px 24px;
  text-align: center;
}

.cta span {
  color: var(--muted);
}

@media (max-width: 1100px) {
  .grid {
    grid-template-columns: repeat(3, 1fr);
  }
}

@media (max-width: 800px) {
  .grid {
    grid-template-columns: repeat(2, 1fr);
  }
}

@media (max-width: 540px) {
  .grid {
    grid-template-columns: 1fr;
    gap: 12px;
  }

  .cta .btn {
    width: 100%;
  }
}
</style>
