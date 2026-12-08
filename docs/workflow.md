# MEREYTOI — рабочий порядок (frontend)

Практическая памятка: команды, пути и порядок проверок, чтобы не проводить полный аудит проекта перед каждой задачей. Правила (git, безопасность, production, уровни QA, формат отчёта) — в [CLAUDE.md](../CLAUDE.md); здесь они не повторяются, только ссылки на разделы.

Для небольшой правки запускать только проверки, относящиеся к ней (CLAUDE.md §23 QA QUICK, §24). Проверку расширять, если нашлась проблема.

## 1. Запуск frontend и проверка изменений

Frontend — Next.js 16 в `frontend/` (скрипты `dev`, `build`, `start`, `lint` в `frontend/package.json`). Тестового раннера во frontend нет.

### Локальный стенд

Backend и база стенда не входят в репозиторий; на машине разработки они лежат в `~/mereytoi-qa-stand/`:

| Что | Как |
|---|---|
| База | Docker-контейнер `mereytoi-qa-pg`, порт 55437: `docker start mereytoi-qa-pg` |
| Backend | `~/mereytoi-qa-stand/run.sh` → `http://localhost:8092` (секреты берёт из контейнера, не печатает) |
| Проверка | `curl -s -o /dev/null -w "%{http_code}" http://localhost:8092/api/health` → `200` |

Production (`https://mereytoi.kz`) для проверок не используется (CLAUDE.md §6).

### Сайт

Быстрый просмотр при правке:

```bash
cd frontend
NEXT_PUBLIC_API_URL=http://localhost:8092 BACKEND_API_URL=http://localhost:8092 npx next dev -p 3107
```

Для автоматических проверок (Playwright) — production-сборка. Dev-сервер (Turbopack) под нагрузкой тестов отдаёт `ChunkLoadError` и не гидратирует страницы, из-за чего проверки падают ложно:

```bash
cd frontend
NEXT_PUBLIC_API_URL=http://localhost:8092 BACKEND_API_URL=http://localhost:8092 npx next build
NEXT_PUBLIC_API_URL=http://localhost:8092 BACKEND_API_URL=http://localhost:8092 npx next start -p 3107
```

`NEXT_PUBLIC_API_URL` вшивается при сборке. Локальная `.next` не деплоится: Docker-образ собирается заново в GitHub Actions.

Страница услуги (`/services/[id]`) загружается на сервере, поэтому подменить её данные в браузере нельзя. Нужное состояние временно создают в базе стенда и затем возвращают.

### Проверки

```bash
cd frontend
npx next build                      # должно быть «✓ Compiled successfully»
npx eslint <изменённые файлы>       # только затронутые файлы
cd .. && git diff --check
```

Сравнение ESLint с main: ошибки `react-hooks/set-state-in-effect` уже есть в main — 2 в `FloatingManagerWidget.jsx` и 3 в `context/AppProviders.jsx`, плюс предупреждение `<img>` в `ServiceDetail.jsx`. Новыми считаются только ошибки сверх этих.

Playwright: скрипты на `playwright-core` лежат в `~/mereytoi-qa-stand/pw/`, Chromium — `~/.cache/ms-playwright/chromium-1234/chrome-linux64/chrome`. В скриптах:
- ждать `waitUntil: 'load'` и паузу около 900 мс, а не `networkidle` — сайт держит фоновые запросы, и `networkidle` иногда не наступает;
- в `addInitScript` задавать `mereytoi-lang`, `mereytoi-theme` и `sessionStorage.mereytoi_manager_greeting_shown = '1'`, иначе само всплывающее приветствие виджета перекроет страницу;
- запросы на `https://wa.me/` перехватывать через `route` и проверять URL; сам WhatsApp не открывать.

Если неясно, появилась ли проблема с изменением или была раньше, сравнить с main рядом:

```bash
git worktree add --detach <scratch>/main-wt origin/main
ln -s "$PWD/frontend/node_modules" <scratch>/main-wt/frontend/node_modules
cd <scratch>/main-wt/frontend && NEXT_PUBLIC_API_URL=http://localhost:8092 BACKEND_API_URL=http://localhost:8092 npx next dev --webpack -p 3108
# после сравнения:
git worktree remove --force <scratch>/main-wt
```

`--webpack` обязателен: Turbopack не принимает `node_modules`-symlink, указывающий за пределы проекта.

Уже существующие дефекты, не связанные с текущими задачами:
- на 320 в KZ любая страница имеет ширину 362 px: не переносится подвал (`.footer__nav`, `.footer__copy`);
- на 320 карточка услуги с кнопками услугодателя имеет ширину 383 px (`.listing-contact__label{white-space:nowrap}`).

### Проверка на телефоне

Устройство `adb -s 4622f67a` — личный телефон владельца, эмулятор не используется. Порядок действий — в CLAUDE.md §26. Дополнительно:
- `adb reverse tcp:3107 tcp:3107` и `adb reverse tcp:8092 tcp:8092`; после проверки снять (`adb reverse --remove`);
- перед каждым действием проверять звонок (`dumpsys telephony.registry` → `mCallState=0`) и приложение на экране;
- контент страниц Chrome не виден в `uiautomator dump` — нужны скриншоты;
- на скриншотах с открытой клавиатурой Chrome показывает подсказки из контактов владельца: обрезать или удалять;
- в WhatsApp ничего не отправлять, черновик стирать.

## 2. Общая WhatsApp-форма, номера, обработчики

| Что | Где |
|---|---|
| Модальное окно «Написать в WhatsApp» (имя, телефон, необязательное мероприятие) | `frontend/src/components/ManagerWhatsAppModal.jsx`, подключено в `frontend/src/app/layout.js` |
| Состояние окна | `frontend/src/context/AppProviders.jsx`, `ManagerChatProvider`: `whatsAppOpen`, `openWhatsAppForm()` (заодно закрывает виджет), `closeWhatsAppForm()` |
| Проверка полей и текст сообщения | `frontend/src/lib/managerWhatsApp.js`: `checkManagerWhatsApp`, `managerWhatsAppText`, `managerWhatsAppHref` |
| Номер агентства — один для звонков и WhatsApp (+7 707 650 0058) | `frontend/src/lib/agencyContact.js` → `AGENCY_NUMBER_DIGITS`; производные: `AGENCY_PHONE_DISPLAY`, `AGENCY_PHONE_TEL` (блок «Контакты»), `HEADER_PHONE_*` (шапка: от 740 px полный номер в основном ряду, уже — только иконка, номер в мобильном меню), `MANAGER_WHATSAPP_DIGITS` (форма). Номер меняется в одном месте |
| Кнопка «Написать в WhatsApp» | `frontend/src/components/WhatsAppCtaButton.jsx` (`place` — метка для аналитики) |

Где стоит кнопка (в шапке её нет — там телефон агентства):
- первый экран и карточки цен главной — `components/home/Hero.jsx`, `components/home/PricingPackages.jsx`;
- карточка услуги без цены — `components/services/ServiceDetail.jsx`;
- посадочные страницы — `app/toi-almaty`, `app/wedding-almaty`, `app/yubiley-almaty`, `app/corporate-almaty` (`page.js`).

Окно открывают также:
- ссылка в меню виджета — `components/FloatingManagerWidget.jsx`;
- значок «WA» в блоке контактов — `components/home/Contacts.jsx`.

Контакты услугодателя (`components/services/ListingContactButtons.jsx`, `lib/phone.js` → `listingWhatsAppHref`) ведут только на номер этого услугодателя, никогда на номер агентства.

`data-testid` для проверок: `whatsapp-cta` (с `data-place`), `manager-whatsapp-form`, `manager-whatsapp-go`, `manager-whatsapp-error`, `wa-modal-close`, `manager-whatsapp-open` (виджет), `contacts-whatsapp`, `header-phone` (телефон в ряду шапки), `nav-phone` (номер в мобильном меню). Проверка шапки — `~/mereytoi-qa-stand/pw/hdr-row.js`.

## 3. Проверки для небольших изменений интерфейса

Минимум:
1. `npx next build`, `npx eslint <изменённые файлы>`, `git diff --check`.
2. Только затронутые страницы: ширины 320, 390 и 1280; на 1024 — если менялась шапка.
3. RU/KZ/EN — если менялся текст. Светлая и тёмная темы — если менялись цвета или фон.
4. Если меняется поведение (открытие формы, ссылка): одна проверка перехода до конца — номер и текст в URL `wa.me`.

Не повторять без причины (CLAUDE.md §24): полный прогон всех страниц, проверку на телефоне при чисто визуальной правке, Android-сборку, проверки backend.

Расширять проверку, если:
- изменился общий компонент (шапка, `WhatsAppCtaButton`, модальное окно) — прогнать все места его использования;
- нашлось переполнение или обрезанный текст — сравнить с main (см. выше);
- поменялся номер или текст сообщения — проверить ссылку `wa.me` хотя бы из одного места.

## 4. Отделение изменений задачи от посторонних правок

В рабочей копии постоянно лежат правки владельца, которые не входят в задачи:
- `docker-compose.prod.yml` (изменён);
- `docs/javascript-snippets.md`, `docs/typescript-snippets.md` (не отслеживаются).

Их не трогать, не добавлять в commit, не делать для них stash и checkout. Существующий `stash@{0}` (Flutter WIP) не трогать.

Порядок:

```bash
git status --short                   # что изменено до начала
git checkout -b <ветка> origin/main  # новая задача — от актуального main; локальные правки переносятся
git add <явные пути файлов задачи>   # не «git add -A» и не «git add .»
git diff --cached --stat             # в индексе только файлы задачи
git diff --cached --check
git diff --cached | grep -iE "password|secret|token|api[_-]?key|BEGIN .*KEY"   # должно быть пусто
```

## 5. Commit, push, PR, deploy

Правила — CLAUDE.md §4 (без явной команды не делать commit, push, merge, deploy), §22 и §29.

- **PR.** На этой машине нет `gh` и токена GitHub. PR открывается по ссылке `https://github.com/almukhanbetov/mereytoi/compare/main...<ветка>?expand=1`. Текст описания сохраняется в `~/mereytoi-qa-screens/<дата-задача>/PR-description.md`.
- **Перед «обновлением PR» проверить, не смёржен ли он уже.** Ветку `feature/manager-whatsapp-form` мёржили несколько раз (#61–#63); новые commit в смёрженную ветку требуют нового PR:

  ```bash
  curl -s "https://api.github.com/repos/almukhanbetov/mereytoi/pulls?head=almukhanbetov:<ветка>&state=all"
  git fetch origin && git log --oneline origin/main..<ветка>   # что ещё не в main
  ```
- **Deploy.** Push в `main`, в том числе merge PR, запускает `.github/workflows/deploy.yml`: сборка образов backend и frontend в Docker Hub, затем выкатка на VPS. Merge = deploy. После deploy — PROD SMOKE (CLAUDE.md §23).
- **Скриншоты** — в `~/mereytoi-qa-screens/<дата-задача>/`. Не в репозиторий и не во временную папку: её очищает перезагрузка.
