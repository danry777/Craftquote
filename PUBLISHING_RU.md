# Как опубликовать CraftQuote на GitHub

## 1. Создай репозиторий

1. Зарегистрируйся на [github.com](https://github.com/).
2. Нажми **New repository**.
3. Название: `craftquote`.
4. Выбери **Public**.
5. Не добавляй GitHub README, `.gitignore` или лицензию: они уже есть в проекте.
6. Создай репозиторий.

## 2. Отправь файлы

Распакуй архив проекта. Установи Git, открой терминал в распакованной папке `craftquote` и выполни команды, заменив `YOUR-USERNAME` на свой GitHub username:

```bash
git init
git add .
git commit -m "Initial CraftQuote release"
git branch -M main
git remote add origin https://github.com/YOUR-USERNAME/craftquote.git
git push -u origin main
```

GitHub может попросить авторизоваться через браузер. Не вводи пароль GitHub в сторонние программы и никому не отправляй токены доступа.

## 3. Опубликуй демо-сайт

В репозитории открой **Settings → Pages**, в разделе Build and deployment выбери **GitHub Actions**. После этого workflow из `.github/workflows/pages.yml` опубликует сайт при отправке ветки `main`. Ссылка появится в разделе Pages и в успешном запуске Actions.

## 4. Перед заявкой в OpenAI

- Проверь приложение сам и попроси нескольких реальных пользователей из мебельной сферы проверить сметы.
- Исправляй замечания, добавляй тесты для изменений расчётов, отвечай на Issues и документируй релизы.
- Не публикуй данные настоящих клиентов, цены по закрытым договорам, телефоны или адреса.
- Не покупай звёзды и не выдумывай пользователей, загрузки или историю поддержки.
- Не называй себя основным сопровождающим, пока не можешь самостоятельно объяснить код и поддерживать репозиторий.

## Черновик для поля «Why does this repository qualify?»

Используй этот текст только после того, как действительно возьмёшь проект на поддержку и проверишь его в реальном рабочем процессе. Не добавляй метрики, которых нет.

> CraftQuote is a free, privacy-first estimator for independent furniture workshops. It combines panel-material estimates, edge banding, hardware, labour, additional costs and markup in one browser tool. It requires no account or backend, stores estimates locally and supports CSV/JSON export. I am the primary maintainer, responsible for the code, documentation, automated tests, issue triage and future releases.

## Если запрашиваешь API-кредиты

> I would use API credits for Codex-assisted pull-request review, test generation, and release automation. Customer names, addresses, quotes, and other private workshop data will stay out of API requests; the application is designed to keep estimate data in the user's browser.

API-кредиты — отдельная дополнительная льгота. Не отмечай её, если не собираешься реально использовать кредиты в работе над открытым проектом.
