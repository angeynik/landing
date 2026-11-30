# Лендинг MyHome — умный дом под ключ

Продающая страница системы умного дома: показывает возможности, даёт попробовать
интерактивную демо-панель и собирает заявки (консультация, установка, обратный звонок, расчёт стоимости).

- Фронтенд: Vue 3 + Vite (`src/`).
- Сервер: Node.js без зависимостей (`server/`). Принимает заявки, сохраняет в `data/leads.jsonl`,
  при желании присылает в Telegram и отдаёт собранный сайт из `dist/`.

## Запуск

```bash
npm ci
cp .env.example .env      # задать LANDING_ADMIN_TOKEN, при желании Telegram
npm run build             # сборка в dist/
npm start                 # http://localhost:3100
```

Разработка: `npm run serve` — сайт с горячей перезагрузкой и приём заявок в `data/leads.jsonl`
(просмотр: `/api/leads?token=dev`, если `LANDING_ADMIN_TOKEN` не задан).

Тесты: `npm test` (телефон, проверка заявок, API, статика).

## Перед публикацией заполнить

1. `src/config.js` — телефон, Telegram, e-mail, город, часы работы, реквизиты, текст оффера.
2. `public/privacy.html` — реквизиты оператора и сроки хранения (сейчас шаблон).
3. `index.html` — при необходимости заголовок/описание для поиска; добавить код Яндекс Метрики
   и указать её номер в `analytics.metrikaId` (`src/config.js`).

## Заявки

- Файл: `data/leads.jsonl` (одна заявка — одна строка JSON).
- Просмотр: `GET /api/leads` с заголовком `Authorization: Bearer <LANDING_ADMIN_TOKEN>`.
- Выгрузка в Excel: `/api/leads?format=csv&token=<LANDING_ADMIN_TOKEN>` (разделитель «;», кириллица открывается корректно).
- Telegram: `LANDING_TG_TOKEN` (токен бота от @BotFather) и `LANDING_TG_CHAT_ID` (ваш чат или группа менеджеров).
- Защита от спама: скрытое поле-ловушка и не больше 5 заявок с одного IP за 10 минут.

Цели аналитики (если подключены Метрика или gtag): `lead`, `quiz_start`, `demo_interaction`, `exit_intent`, `package_click`.

Пакеты «Старт», «Комфорт», «Максимум» (состав и цены) — в `src/config.js`, массив `packages`.

## Размещение за nginx

```nginx
server {
    server_name example.by;
    location / {
        proxy_pass http://127.0.0.1:3100;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    }
}
```

И `LANDING_TRUST_PROXY=true` в `.env`, чтобы ограничение частоты считало реальные IP посетителей.
