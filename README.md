# Evarise

**[Открыть Evarise / Open live app](https://evarise.xxxiquet.com/)** · [Русский](#русский) · [English](#english) · [Технологии](#технологии) · [Technology stack](#technology-stack)

**Тестовый проект для отбора на стажировку Vibe Coder.** Evarise помогает планировать личные задачи. В агенде видно, что пора сделать, а на канбан-доске - что уже в работе. Оба вида показывают один список.

**A take-home project built for the Vibe Coder internship application.** Evarise is a personal task tracker. The agenda shows what is due, and the Kanban board shows what is in progress. Both views use the same list.

![Агенда с задачами на сегодня и завтра / Agenda with tasks due today and tomorrow](docs/agenda.png)

<details>
<summary>Те же задачи на канбан-доске / The same tasks on the Kanban board</summary>

![Задачи в трех колонках по статусу / Tasks in three columns grouped by status](docs/kanban.png)

</details>

## Русский

[Открыть Evarise в браузере](https://evarise.xxxiquet.com/) · [Агенда](docs/agenda.png) · [Канбан](docs/kanban.png)

Для проверки нажмите "Зарегистрироваться", укажите вымышленный адрес и придумайте отдельный пароль. Задачи сохраняются на сервере. Не вводите личные данные.

### Технологии

| Часть проекта | Что используется |
| --- | --- |
| Интерфейс | React, TypeScript, HTML и CSS |
| Иконки и иллюстрации | Lucide React и встроенная SVG-графика |
| Сборка и зависимости | Vite и npm |
| Сервер | Node.js и встроенный модуль `node:http` |
| Обмен данными | Fetch API и JSON |
| Регистрация и вход | Better Auth, сеансы с cookie HttpOnly |
| Хранение данных | SQLite через `node:sqlite` |
| Автоматические проверки | `node:test` и `node:assert` для логики и сервера, Playwright и Chrome для интерфейса |
| Развертывание | Виртуальный сервер Timeweb Cloud, Ubuntu, systemd, Caddy и HTTPS с сертификатом Let's Encrypt |
| Разработка с ИИ | OpenAI Codex |

### Локальный запуск

Нужны Node.js 24.15 или новее и npm. В папке проекта выполните

```sh
npm ci
npm run dev
```

Откройте [http://127.0.0.1:4173](http://127.0.0.1:4173) и нажмите "Зарегистрироваться". Для проверки можно указать адрес вида `demo@example.test` и придумать отдельный пароль из 8-128 символов. Приложение не отправляет письма. После регистрации откроется знакомство из четырех шагов. Его можно пропустить или снова открыть кнопкой "?" рядом с названием.

Команда `npm run dev` проверяет типы, собирает интерфейс и запускает сервер. После изменений повторите ее. Для остановки нажмите Ctrl+C. Для повторного запуска готовой сборки выполните `npm start`. Если порт занят, задайте другой через переменную окружения `PORT` и откройте адрес из терминала.

### Как проверить за минуту

1. Введите "Собрать рюкзак". Кнопкой с ползунками откройте детали, выберите в календаре "Завтра" и нажмите "+", "Добавить" или Enter.
2. В агенде откройте задачу по названию и добавьте описание. На вкладке "Канбан" перенесите карточку в "В работе". Статус также можно выбрать из списка или изменить стрелками с клавиатуры.
3. Нажмите круг слева и обновите страницу. Задача останется в группе "Готово". Повторное нажатие вернет ее в работу.
4. Нажмите корзину и выберите "Отмена" или нажмите Esc. Задача останется в списке. Чтобы удалить ее окончательно, откройте окно еще раз и нажмите "Удалить".

### Как хранятся данные

Интерфейс на React и TypeScript собирается с помощью Vite. Сервер Node.js проверяет сеанс через Better Auth и сохраняет задачи в SQLite. При чтении и изменении он сверяет владельца задачи с пользователем из сеанса. После успешной записи интерфейс обновляет общий список. Срок - календарная дата по местному времени устройства.

- При локальном запуске сервер по умолчанию создает базу `.local/data/tracker.sqlite` и ключ `.local/data/auth.key`. Каталог можно изменить через `STATE_DIRECTORY`. Сохраните оба файла между запусками. Не публикуйте их.
- Пароли хранятся в виде хешей. База не зашифрована. В ней доступны адреса почты, задачи и данные сеансов. Используйте тестовые данные.
- Сеанс действует до семи дней. "Запомнить меня" сохраняет вход между запусками браузера. Выход завершает сеанс на сервере. Подтверждения почты и восстановления пароля нет.
- Для локального запуска настройка HTTPS не нужна. При развертывании с Caddy переменная `PUBLIC_ORIGIN` задает адрес сайта с `https://` без пути и завершающего слеша.
- Для записи нужна связь с сервером. Изменения из другой вкладки видны после обновления страницы.

### Проверки

```sh
npm run check
npm test
npm run build
npm run test:browser
```

Команды проверяют типы, запускают тесты календаря и сервера, собирают приложение и проверяют его в Chrome через Playwright. Для последней команды нужна свежая сборка. На macOS тест ищет Google Chrome в стандартной папке. Другой путь к Chrome или совместимому Chromium задайте через `CHROME_PATH`. Тесты используют временные базы. Снимки сохраняются в `test-results/`. Окно 375 × 812 имитирует экран телефона.

### Использование ИИ

OpenAI Codex использовался для разработки интерфейса и сервера, написания тестов, проверки сценариев в Chrome, исправления ошибок и подготовки документации.

## English

[Open Evarise in your browser](https://evarise.xxxiquet.com/) · [Agenda](docs/agenda.png) · [Kanban](docs/kanban.png)

The interface is in Russian. Select "Зарегистрироваться" (Sign up), use a fictional email address and choose a unique password. Tasks are stored on the server. Please use test data only.

### Technology stack

| Component | Technologies |
| --- | --- |
| User interface | React, TypeScript, HTML and CSS |
| Icons and illustrations | Lucide React and inline SVG |
| Build and dependencies | Vite and npm |
| Server | Node.js and the built-in `node:http` module |
| Client-server communication | Fetch API and JSON |
| Authentication | Better Auth and sessions with HttpOnly cookies |
| Storage | SQLite via `node:sqlite` |
| Automated tests | `node:test` and `node:assert` for application logic and server tests, Playwright and Chrome for browser tests |
| Deployment | Timeweb Cloud VPS, Ubuntu, systemd, Caddy and HTTPS with a Let's Encrypt certificate |
| AI-assisted development | OpenAI Codex |

### Run locally

Use Node.js 24.15 or later and npm. From the project directory, run

```sh
npm ci
npm run dev
```

Open [http://127.0.0.1:4173](http://127.0.0.1:4173) and select "Зарегистрироваться" (Sign up). The interface is in Russian. Use a test address such as `demo@example.test` and a unique 8-128 character password. The app sends no email. A four-step tour opens after registration. Skip it or reopen it with the "?" button next to the logo.

`npm run dev` checks types, builds the interface and starts the server. Run it again after changes. Press Ctrl+C to stop. Use `npm start` to restart an existing build. If the port is busy, set the `PORT` environment variable and open the address printed in the terminal.

### One-minute walkthrough

1. Type "Pack a backpack". Open the details with the sliders button, choose "Завтра" (Tomorrow) in the calendar and press "+", "Добавить" (Add) or Enter.
2. Click the task title in the agenda to add a description. Open "Канбан" (Kanban) and drag the card to "В работе" (In progress). You can also use the status menu or focus it and press the arrow keys.
3. Click the circle on the left and reload the page. The task stays in "Готово" (Done). Click the circle again to return it to In progress.
4. Click the trash icon and choose "Отмена" (Cancel) or press Esc. The task stays in the list. To delete it permanently, reopen the dialog and select "Удалить" (Delete).

### Data and limitations

Vite builds the React and TypeScript interface. The Node.js server checks the session with Better Auth and stores tasks in SQLite. It checks task ownership against the session on reads and writes. Both views update from the same list after a successful save. Due dates follow the local calendar on the device.

- By default, the local server creates `.local/data/tracker.sqlite` and `.local/data/auth.key`. Set `STATE_DIRECTORY` to change the data directory. Keep both files between runs and keep them private.
- Passwords are hashed. The database is unencrypted and contains email addresses, tasks and session data. Use test data.
- Sessions last up to seven days. "Запомнить меня" (Remember me) keeps you signed in across browser restarts. Signing out ends the session on the server. Email verification and password recovery are unavailable.
- Local setup does not require HTTPS. When deploying behind Caddy, set `PUBLIC_ORIGIN` to the site's HTTPS origin without a path or trailing slash.
- Saving requires a connection to the server. Reload the page to see changes made in another tab.

### Tests

```sh
npm run check
npm test
npm run build
npm run test:browser
```

These commands check types, run calendar and server tests, build the app and run Playwright tests in Chrome. The browser tests need a fresh build. On macOS, the tests look for Google Chrome in its default location. Set `CHROME_PATH` to use another Chrome or compatible Chromium executable. Tests use temporary databases and save screenshots to `test-results/`. A 375 × 812 browser window simulates a phone screen.

### AI tools

OpenAI Codex assisted with the interface and server, automated tests, browser checks in Chrome, bug fixes and documentation.
