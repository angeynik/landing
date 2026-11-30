<script setup>
import AppIcon from './AppIcon.vue';
import LeadForm from './LeadForm.vue';
import { site } from '../config.js';
</script>

<template>
  <section id="contact" class="section final">
    <div class="final__glow" aria-hidden="true" />
    <div class="container final__in">
      <div v-reveal class="text">
        <div class="eyebrow">Начните сегодня</div>
        <h2 class="h2">Получите бесплатную консультацию и&nbsp;смету для&nbsp;вашего дома</h2>
        <p class="lead">{{ site.offer }}. Перезвоним за {{ site.responseTime }}, ответим на вопросы и предложим решение под ваш бюджет.</p>

        <ul class="perks">
          <li><AppIcon name="check" :size="20" :stroke="2.6" />Консультация ни к чему не обязывает</li>
          <li><AppIcon name="check" :size="20" :stroke="2.6" />Смета с вариантами под разный бюджет</li>
          <li><AppIcon name="check" :size="20" :stroke="2.6" />Можно начать с малого и расширять систему</li>
        </ul>

        <div class="contacts">
          <a :href="site.phoneHref" class="contact">
            <span class="contact__icon"><AppIcon name="phone" :size="22" /></span>
            <span><small>Позвонить</small><b>{{ site.phone }}</b></span>
          </a>
          <a :href="site.telegram" target="_blank" rel="noopener" class="contact">
            <span class="contact__icon contact__icon--tg"><AppIcon name="send" :size="22" /></span>
            <span><small>Написать в Telegram</small><b>Чат с инженером</b></span>
          </a>
        </div>
      </div>

      <div v-reveal="100" class="form card">
        <h3>Оставьте заявку</h3>
        <p class="form__sub"><AppIcon name="clock" :size="16" />{{ site.workHours }}</p>
        <LeadForm type="consultation" :show-comment="true" submit-label="Получить консультацию" source="финальная форма" />
      </div>
    </div>
  </section>
</template>

<style scoped>
.final {
  overflow: hidden;
}

.final__glow {
  position: absolute;
  inset: 0;
  background:
    radial-gradient(700px 500px at 85% 50%, rgba(255, 140, 60, 0.16), transparent 70%),
    radial-gradient(500px 400px at 0% 100%, rgba(79, 209, 197, 0.08), transparent 70%);
}

.final__in {
  position: relative;
  display: grid;
  grid-template-columns: 1.1fr 1fr;
  gap: 64px;
  align-items: center;
}

.perks {
  list-style: none;
  padding: 0;
  margin: 28px 0 36px;
  display: grid;
  gap: 12px;
  font-weight: 600;
}

.perks li {
  display: flex;
  gap: 12px;
  align-items: center;
}

.perks svg {
  color: var(--ok);
  flex: none;
}

.contacts {
  display: flex;
  flex-wrap: wrap;
  gap: 16px;
}

.contact {
  display: flex;
  align-items: center;
  gap: 14px;
  padding: 14px 20px 14px 14px;
  border-radius: 18px;
  border: 1px solid var(--line-2);
  transition: border-color 0.2s, background 0.2s;
}

.contact:hover {
  border-color: rgba(255, 181, 71, 0.45);
  background: rgba(255, 255, 255, 0.03);
}

.contact small {
  display: block;
  color: var(--muted);
  font-size: 13px;
}

.contact b {
  white-space: nowrap;
}

.contact__icon {
  width: 46px;
  height: 46px;
  border-radius: 14px;
  display: grid;
  place-items: center;
  background: rgba(255, 181, 71, 0.14);
  color: var(--accent);
}

.contact__icon--tg {
  background: rgba(79, 209, 197, 0.14);
  color: var(--cool);
}

.form {
  padding: 34px;
  background: linear-gradient(160deg, #1b2333, #151b28);
  border-color: var(--line-2);
  box-shadow: var(--shadow);
}

.form h3 {
  font-size: 26px;
  margin: 0 0 4px;
}

.form__sub {
  display: flex;
  align-items: center;
  gap: 8px;
  color: var(--muted);
  margin: 0 0 24px;
  font-size: 15px;
}

@media (max-width: 960px) {
  .final__in {
    grid-template-columns: 1fr;
    gap: 40px;
  }
}

@media (max-width: 560px) {
  .form {
    padding: 24px 16px;
  }

  .contact {
    width: 100%;
  }
}
</style>
