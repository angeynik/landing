<script setup>
import { computed } from 'vue';
import AppIcon from '../../components/AppIcon.vue';
import { state, counts, limit, currentPackage, changeQty, minPackageForGroup } from '../store.js';
import { getGroup } from '../rules.js';

const props = defineProps({ step: { type: Object, required: true } });

const devices = computed(() => state.catalog.devices.filter((d) => d.step === props.step.id));
const groupsHere = computed(() => [...new Set(devices.value.map((d) => d.group))].map((id) => getGroup(state.catalog, id)));

const qty = (id) => state.config.devices[id] || 0;
const lim = (groupId) => limit(groupId);
const lockedIn = (d) => lim(d.group) === 0 && qty(d.id) === 0;

function onInput(d, e) {
  const v = e.target.value;
  if (v === '') return;
  changeQty(d.id, v);
  e.target.value = qty(d.id);
}
</script>

<template>
  <div>
    <div class="head">
      <span class="head__icon"><AppIcon :name="step.icon" :size="26" /></span>
      <div>
        <h2>{{ step.title }}</h2>
        <p class="sub">{{ step.intro }}</p>
      </div>
    </div>

    <div class="limits">
      <span v-for="g in groupsHere" :key="g.id" class="limit" :class="{ full: counts[g.id] >= lim(g.id) && lim(g.id) !== Infinity && lim(g.id) > 0, none: lim(g.id) === 0 }">
        {{ g.name }}:
        <b>{{ counts[g.id] }} / {{ lim(g.id) === Infinity ? '∞' : lim(g.id) }}</b>
      </span>
      <span class="limit limit--pkg">пакет «{{ currentPackage.name }}»{{ state.config.package ? '' : ' (подобран)' }}</span>
    </div>

    <ul class="list">
      <li v-for="d in devices" :key="d.id" class="dev" :class="{ on: qty(d.id) > 0, locked: lockedIn(d) && state.config.package }">
        <span class="dev__icon"><AppIcon :name="d.icon" :size="24" /></span>
        <div class="dev__text">
          <b>{{ d.name }}</b>
          <p>{{ d.benefit }}</p>
          <span v-if="lockedIn(d) && state.config.package" class="lock-note">
            <AppIcon name="lock" :size="14" />Доступно в пакете «{{ minPackageForGroup(d.group)?.name }}»
          </span>
        </div>
        <div class="qty" role="group" :aria-label="`Количество: ${d.name}`">
          <button :disabled="!qty(d.id)" aria-label="Меньше" @click="changeQty(d.id, qty(d.id) - 1)">
            <AppIcon name="minus" :size="18" :stroke="2.4" />
          </button>
          <input
            :value="qty(d.id)"
            type="number"
            inputmode="numeric"
            min="0"
            max="999"
            :aria-label="d.name"
            @change="onInput(d, $event)"
          />
          <button aria-label="Больше" @click="changeQty(d.id, qty(d.id) + 1)">
            <AppIcon name="plus" :size="18" :stroke="2.4" />
          </button>
        </div>
      </li>
    </ul>
  </div>
</template>

<style scoped>
.head {
  display: flex;
  gap: 16px;
  align-items: flex-start;
  margin-bottom: 18px;
}

.head__icon {
  flex: none;
  width: 52px;
  height: 52px;
  border-radius: 15px;
  display: grid;
  place-items: center;
  background: rgba(255, 181, 71, 0.12);
  color: var(--accent);
}

h2 {
  margin: 0 0 4px;
  font-size: 26px;
  letter-spacing: -0.01em;
}

.sub {
  margin: 0;
  color: var(--muted);
}

.limits {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-bottom: 18px;
}

.limit {
  padding: 6px 12px;
  border-radius: 999px;
  background: var(--fill-2);
  font-size: 13px;
  color: var(--muted);
}

.limit b {
  color: var(--text);
  font-variant-numeric: tabular-nums;
}

.limit.full {
  background: rgba(255, 181, 71, 0.14);
}

.limit.full b {
  color: var(--accent);
}

.limit.none {
  opacity: 0.7;
}

.limit--pkg {
  background: transparent;
  border: 1px dashed var(--line-3);
}

.list {
  list-style: none;
  padding: 0;
  margin: 0;
  display: grid;
  gap: 10px;
}

.dev {
  display: grid;
  grid-template-columns: auto 1fr auto;
  gap: 16px;
  align-items: center;
  padding: 16px 18px;
  border-radius: 16px;
  border: 1px solid var(--line);
  background: var(--fill);
  transition: border-color 0.15s, background 0.15s;
}

.dev.on {
  border-color: rgba(255, 181, 71, 0.45);
  background: rgba(255, 181, 71, 0.06);
}

.dev__icon {
  width: 46px;
  height: 46px;
  border-radius: 13px;
  display: grid;
  place-items: center;
  background: var(--fill-2);
  color: var(--muted);
}

.on .dev__icon {
  color: var(--accent);
}

.dev__text b {
  font-size: 16px;
}

.dev__text p {
  margin: 2px 0 0;
  font-size: 14px;
  line-height: 1.45;
  color: var(--muted);
}

.locked .dev__text {
  opacity: 0.75;
}

.lock-note {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  margin-top: 6px;
  font-size: 13px;
  font-weight: 700;
  color: var(--accent);
}

.qty {
  display: flex;
  align-items: center;
  gap: 2px;
  padding: 3px;
  border-radius: 12px;
  background: var(--fill-2);
}

.qty button {
  width: 38px;
  height: 38px;
  border: 0;
  border-radius: 9px;
  background: var(--surface);
  display: grid;
  place-items: center;
  box-shadow: 0 1px 2px rgba(0, 0, 0, 0.12);
}

.qty button:disabled {
  opacity: 0.4;
  cursor: default;
}

.qty input {
  width: 48px;
  border: 0;
  background: transparent;
  text-align: center;
  font-weight: 800;
  font-size: 17px;
  font-variant-numeric: tabular-nums;
  -moz-appearance: textfield;
  appearance: textfield;
}

.qty input::-webkit-outer-spin-button,
.qty input::-webkit-inner-spin-button {
  -webkit-appearance: none;
  margin: 0;
}

.qty input:focus {
  outline: 2px solid var(--accent);
  border-radius: 8px;
}

@media (max-width: 640px) {
  h2 {
    font-size: 22px;
  }

  .head__icon {
    display: none;
  }

  .dev {
    grid-template-columns: auto 1fr;
    padding: 14px;
  }

  .dev__icon {
    width: 40px;
    height: 40px;
  }

  .qty {
    grid-column: 1 / -1;
    justify-self: end;
  }
}
</style>
