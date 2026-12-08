# Nordstar Cargo: сайт (демо)

Лендинг для Nordstar Cargo: перевозки на 26 ft box truck с гидробортом (liftgate) по США, для отправителей и брокеров.

```bash
npm install
npm run dev        # http://localhost:5260
npm run build      # продакшн-сборка (страница статическая)
npm run lint && npm run typecheck
```

## Что на странице

1. **Hero.** 3D-трак Nordstar едет по трассе (Three.js, кодом, без готовых моделей). Строка «Pickup / Delivery» сразу переносит маршрут в форму заявки. Есть кнопка паузы анимации.
2. **Intro.** Большой текст проявляется по словам при скролле (React Bits ScrollReveal).
3. **Services.** Лента из 4 карточек с фото, «+» открывает детали.
4. **Equipment.** «No dock? No problem.» Сцена закреплена, по скроллу: дверь-роллета открывается, внутри загорается свет, лифтгейт выезжает, раскладывается и поднимается, рохля выкатывает паллет, борт опускает его на землю, паллет откатывается. Справа шаги оборудования.
5. **Why Nordstar.** Фото с раскрытием маской и аккордеон из 5 пунктов наброска.
6. **Quote и карта.** Форма заявки и карта США из точек; при вводе города или ZIP рисуется маршрут и примерное расстояние.
7. **Finale.** Кадр раскрывается на весь экран, «Let’s move your freight.», звонок диспетчеру или заявка.
8. **Footer.** Ссылки, телефон, большой вордмарк.

## Заглушки (заменить на данные клиента)

- Логотип и слоган временные (звезда и NORDSTAR): `src/components/site/Logo.tsx` и ливрея на кузове в `src/components/three/textures.ts`.
- Телефон `(864) 555-0147` взят из наброска: `src/lib/site.ts`.
- «Room for up to 12 standard pallets» это типовая вместимость 26 ft, подтвердить.
- «Fully insured, certificate on request» и «DOT compliant» взяты из наброска, подтвердить формулировки.
- Форма заявки пока никуда не отправляет, только показывает подтверждение. Подключить почту, Telegram или CRM.
- Номера MC/USDOT и адрес не указаны, нужны от клиента.

## Устройство

- `src/components/three/truck/`: модель трака (кабина, кузов, роллета, лифтгейт, колёса), паллеты и рохля.
- `src/components/three/HeroScene.tsx`: трасса, поля, лесополосы, ЛЭП, камера hero.
- `src/components/three/UnloadScene.tsx`: сценарий разгрузки по прогрессу скролла (`PHASES`).
- `src/data/us-map.json`: точки карты (us-atlas, данные US Census, public domain). Пересобрать: `npm run map`.
- `public/photos/`: фото Unsplash (Unsplash License). `public/renders/`: рендеры нашего трака из 3D-сцен.
- `media/`: скриншоты для показа.

Стек: Next.js 16, Tailwind 4, React Three Fiber, drei и postprocessing (AO, bloom), GSAP с ScrollTrigger, Lenis, React Bits (ScrollReveal, StaggeredMenu), иконки Phosphor, шрифт Mona Sans.
