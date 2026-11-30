# Q1 Самовывоз

Публичный каталог заведений Караганды с меню, самовывозом и бронированием столов.
Продукт экосистемы Q1 от MindTech.

> ⚠️ **Сайт работает с настоящим API.** Заказы, брони и отзывы, оформленные на сайте, уходят
> в заведение и обрабатываются персоналом.
>
> - `npm run dev` → тестовый бэкенд `https://test.mindtech.kz` — здесь можно проверять оформление.
> - `npm run build` и `npm run preview` → **боевой** бэкенд `https://api.mindtech.kz`.
>   Не оформляйте тестовые заказы и брони в прод-сборке.

## Что умеет сайт

- **Каталог** (`/`): заведения из API, карусель и подборки по `promotion_level`
  (3 — баннер, 2 — «Мы рекомендуем», 1 — «Топ заведений», 0 — каталог), статус «открыто/закрыто»
  по `opening_hours` в часовом поясе заведения, поиск по заведениям и блюдам.
- **Меню заведения** (`/:slug/`): несколько меню, категории, поиск блюда, карточка блюда с модификаторами.
- **Корзина и самовывоз**: корзина хранится в `localStorage` по заведению. Перед оформлением цены,
  наличие, модификаторы и скидка сверяются с сервером. Заказ создаётся идемпотентно через `owner_key`:
  повторная отправка после обрыва связи не создаёт дубль.
- **Статус заказа**: обновляется по WebSocket `/ws/guest/status/` с запасным опросом. Можно отменить, пока
  это разрешено (`can_cancel`), и перейти к оплате, если пришёл `payment_url`.
- **Бронирование стола**: выбор даты и времени, поиск свободных столов, схема зала, статус брони и отмена.
- **Оценка заведения**: звёзды, при низкой оценке форма обратной связи.
- **Языки**: казахский, русский, английский, китайский. Язык задаётся параметром `?lang=kk|ru|en|zh`,
  иначе берётся сохранённый выбор, затем язык браузера.

Личный кабинет не реализован, оформление доступно без регистрации.

Стек: React 19, TypeScript, Vite, CSS Modules с дизайн-токенами, Motion, Lucide React, ESLint, Prettier.

## Запуск

```bash
npm install
npm run dev           # http://localhost:5173, тестовый API через прокси Vite
npm run build         # production-сборка в dist/ (боевой API)
npm run preview       # просмотр сборки, http://localhost:4173 (боевой API)
npm run typecheck
npm run lint
npm run format:check
npm test              # юнит-тесты (node --test)
```

Перед коммитом автоматически запускаются Prettier и ESLint на изменённых файлах (husky + lint-staged).
В CI (`.github/workflows/ci.yml`) проверяются typecheck, lint, форматирование, тесты и сборка.

## Адрес API

`src/config/app.config.ts`:

- в dev-режиме — `VITE_API_ORIGIN` или `https://test.mindtech.kz`; запросы `/api` и `/ws` идут через прокси
  Vite (`vite.config.ts`);
- в сборке — `https://api.mindtech.kz`.

Все HTTP-запросы идут через `apiFetch` / `request` из `src/services/api.ts`: там таймаут 20 с,
обработка `429` и `Retry-After`, проверка, что путь остаётся на настроенном origin.

## Структура

```
src/
  app/App.tsx                 каркас, выбор страницы по URL, лоадер Q1
  pages/HomePage.tsx          каталог: карусель, подборки, поиск заведений и блюд
  pages/MenuPage.tsx          страница заведения и меню
  components/commerce/        корзина и оформление (CommerceProvider), карточка блюда (ItemPanel),
                              статус заказа (OrderPanel), бронь (BookingPanel, FloorPlan), оценка (ReviewPanel)
  components/restaurants/     карточки, сетка, карусель заведений
  components/layout/          Header, Footer (MindTech)
  components/ui/              логотип, лоадер, поиск, выбор языка, состояния загрузки/ошибки
  hooks/                      useRestaurants (каталог + live-обновления), useSplash, useNow, useOpeningStatus
  services/                   api (HTTP), live (WebSocket + опрос), menu, restaurants, operations (идемпотентные заказы/брони)
  i18n/                       языки, строки интерфейса, словари переводов
  utils/                      деньги и время (order), телефон, часы работы, кухни, поиск
  types/public-api.ts         типы публичного API
  types/restaurant.ts         внутренняя модель заведения для карточек
  styles/tokens.css           дизайн-токены Q1
tests/
  public-api.test.mjs         юнит-тесты утилит и идемпотентности
  fixture-server.mjs          локальный мок-сервер API на фикстурах (порт 18300)
docs/                         запросы и обратная связь для бэкенда
```

## Маршруты и хостинг

Страницы адресуются путём: `/`, `/:slug/`, а также `/:slug/cart`, `/:slug/order`, `/:slug/booking`
(открывают соответствующую панель). **Хостинг должен отдавать `index.html` на любой путь** (SPA-fallback),
иначе прямая ссылка на заведение вернёт 404:

- Netlify: `public/_redirects` → `/*  /index.html  200`
- Vercel: `vercel.json` → `{ "rewrites": [{ "source": "/(.*)", "destination": "/index.html" }] }`
- nginx: `location / { try_files $uri $uri/ /index.html; }`

## Локальное хранилище

| Ключ                                                             | Что хранит                                  |
| ---------------------------------------------------------------- | ------------------------------------------- |
| `q1:public-cart:v2:{slug}:{api}`                                 | корзина заведения                           |
| `mindtech.pickup.v1:{api}:{slug}` / `mindtech.reservations.v1:…` | `owner_key` для восстановления заказа/брони |
| `q1:last-venue:{api}`                                            | последнее открытое заведение                |
| `q1:booking-venue:{api}`                                         | заведение последней брони                   |
| `q1:review:v1:{api}:{slug}`                                      | состояние оценки                            |
| `q1-pickup:language`                                             | выбранный язык                              |
| `q1-pickup:splash-shown` (sessionStorage)                        | лоадер уже показан в этой сессии            |

Имя и телефон из форм не сохраняются.

## Переводы

- `src/i18n/translations.ts` — типизированные строки каталога, шапки, подвала.
- `src/i18n/runtime.ts`, `src/i18n/commerce.ts` — строки меню, корзины и брони (ключ — русский текст).
- `src/i18n/backend-dictionary.ts` — временный словарь переводов контента меню, пока API не отдаёт переводы по `lang`.

При добавлении строки укажите перевод на все четыре языка.

## Локальный мок API

```bash
node tests/fixture-server.mjs   # http://127.0.0.1:18300
VITE_API_ORIGIN=http://127.0.0.1:18300 npm run dev
```

Мок отвечает фикстурами из `tests/fixtures/` и ничего не отправляет в MindTech.
