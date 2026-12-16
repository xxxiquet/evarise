import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { existsSync, mkdirSync } from 'node:fs'
import { join } from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import { chromium } from 'playwright'
import { localDay } from '../src/tasks.ts'
import { fixture } from './helpers.ts'

const email = 'browser@example.test'
const password = randomUUID()
const chrome = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
const server = await fixture()
const errors: string[] = []
async function openBrowser() {
  const context = await chromium.launchPersistentContext(join(server.directory, 'profile'), {
    executablePath: process.env.CHROME_PATH || (existsSync(chrome) ? chrome : undefined),
    viewport: { width: 1440, height: 900 }, locale: 'ru-RU'
  })
  const tab = context.pages()[0]
  tab.setDefaultTimeout(5000)
  tab.on('pageerror', e => errors.push(e.name))
  tab.on('console', message => {
    if (['warning', 'error'].includes(message.type()) && !/Failed to load resource.*(401|503)/.test(message.text())) {
      errors.push(message.text().slice(0, 130))
    }
  })
  return tab
}
let page = await openBrowser()
const button = (name: string) => page.getByRole('button', { name, exact: true })
const label = (name: string) => page.getByLabel(name, { exact: true })
const group = (name: string) => page.getByRole('region', { name, exact: true })
const shown = (text: string) => page.getByText(text, { exact: true }).first().waitFor()
const title = () => label('Название').last()
const tomorrow = localDay(new Date(), 1)
const taskName = 'Подготовить макет'
const edited = 'Макет <b>текст</b> & "план"'
const longText = 'ДлинноеСлово'.repeat(45)
const details = 'Строка 1\nСтрока 2'
async function screenshot(name: string) {
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
  await page.mouse.move(0, 0)
  await page.screenshot({ path: 'test-results/' + name + '.png', fullPage: name !== 'mobile-editor' })
}
async function credentials(value: string) {
  await label('Электронная почта').fill(email)
  await label('Пароль').fill(value)
  await label('Запомнить меня').check()
}
async function failNext() {
  await page.route('**/api/tasks**', route => route.fulfill({ status: 503, json: {} }), { times: 1 })
}
async function scrollFree() {
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
}

try {
  mkdirSync('test-results', { recursive: true })
  // Переход из README на другом сайте. Внешняя страница подменяется локально.
  await page.route('https://readme.example.test/**', route => route.fulfill({
    contentType: 'text/html', body: `<a href="${server.origin}/">Evarise</a>`
  }))
  await page.goto('https://readme.example.test/')
  const landing = page.waitForResponse(server.origin + '/')
  await page.getByRole('link', { name: 'Evarise' }).click()
  assert.equal((await landing).status(), 200)
  await button('Войти').waitFor()
  const external = { headers: { 'Sec-Fetch-Site': 'cross-site' } }
  for (const path of ['/api/session', '/api/tasks']) {
    assert.equal((await page.request.get(server.origin + path, external)).status(), 403)
  }
  console.log('Переход с другого сайта и запрет внешнего доступа к API - OK')
  await screenshot('login')
  await button('Зарегистрироваться').click()
  await credentials(password)
  await button('Создать аккаунт').click()
  await shown('Пока нет задач')
  assert.ok((await page.context().cookies()).some(c => c.httpOnly && c.expires > Date.now() / 1000))
  await page.context().close()
  page = await openBrowser()
  const cards = page.getByRole('article')
  const dialog = page.getByRole('dialog')
  await page.goto(server.origin)
  await shown('Пока нет задач')
  await page.reload()
  await shown('Пока нет задач')
  await title().fill('    ')
  await title().press('Enter')
  await shown('Введите название задачи.')
  await title().fill('  ' + taskName + '  ')
  await button('Описание, срок и статус').click()
  await label('Описание').fill('Строка 1')
  await label('Описание').press('Enter')
  await label('Описание').pressSequentially('Строка 2')
  await label('Срок').fill(tomorrow)
  await failNext()
  await button('Добавить').click()
  await page.getByRole('alert').waitFor()
  assert.equal(await label('Описание').inputValue(), details)
  assert.equal(await cards.count(), 0)
  await title().press('Enter')
  await group('Завтра').getByText(taskName).waitFor()
  await button('Канбан').click()
  const todo = group('К выполнению')
  const working = group('В работе')
  const done = group('Готово')
  const card = (name: string) => cards.filter({ hasText: name })
  await todo.getByText(taskName).waitFor()
  assert.equal(await page.getByText('Нет задач').count(), 2)
  await failNext()
  await card(taskName).dragTo(working)
  await page.getByRole('alert').waitFor()
  await todo.getByText(taskName).waitFor()
  await card(taskName).dragTo(working)
  await working.getByText(taskName).waitFor()
  assert.equal(await card(taskName).locator('time').getAttribute('datetime'), tomorrow)
  await button('Завершить').click()
  await done.getByText(taskName).waitFor()
  await button('Агенда').click()
  await done.getByText(taskName).waitFor()
  await button('Вернуть в работу').click()
  await group('Завтра').getByText(taskName).waitFor()
  await title().fill(taskName)
  await button('Добавить').dblclick()
  await group('Без срока').getByText(taskName).waitFor()
  assert.equal(await cards.count(), 2)
  assert.equal(await page.getByRole('alert').count(), 0)
  await group('Завтра').getByText(taskName).click()
  assert.equal(await label('Описание').inputValue(), details)
  await title().fill('Отменено')
  await button('Отмена').click()
  await group('Завтра').getByText(taskName).click()
  await title().fill('')
  await button('Сохранить').click()
  await shown('Введите название задачи.')
  await title().fill(edited)
  await label('Описание').fill(longText)
  await failNext()
  await button('Сохранить').click()
  await dialog.getByRole('alert').waitFor()
  assert.equal(await title().inputValue(), edited)
  await button('Сохранить').click()
  await shown(edited)
  assert.equal(await cards.locator('b').count(), 0)
  let deletions = 0
  page.on('request', req => { if (req.method() === 'DELETE') deletions++ })
  const trash = card(taskName).getByTitle('Удалить задачу')
  await trash.click()
  await dialog.getByText(taskName, { exact: true }).waitFor()
  assert.equal(await button('Отмена').evaluate(el => el === document.activeElement), true)
  await button('Отмена').click()
  await dialog.waitFor({ state: 'hidden' })
  assert.equal(await cards.count(), 2)
  await button('Канбан').click()
  await trash.click()
  await page.keyboard.press('Escape')
  await dialog.waitFor({ state: 'hidden' })
  assert.equal(deletions, 0)
  await trash.click()
  await failNext()
  await button('Удалить').click()
  await dialog.getByRole('alert').waitFor()
  await button('Отмена').click()
  assert.equal(await cards.count(), 2)
  await trash.click()
  await button('Удалить').click()
  await card(taskName).waitFor({ state: 'detached' })
  assert.equal(deletions, 2)
  await button('Агенда').click()
  await page.reload()
  await shown(edited)
  await server.restart()
  await page.reload()
  await shown(edited)
  console.log('Регистрация, две задачи, перенос, ошибки записи и перезапуск - OK')

  await page.goto(server.origin + '/index.html')
  await shown(edited)
  const otherTab = await page.context().newPage()
  await otherTab.goto(server.origin)
  await otherTab.getByText(edited).waitFor()
  await button('Выйти').click()
  await otherTab.getByRole('button', { name: 'Войти', exact: true }).waitFor()
  await otherTab.close()
  await button('Войти').waitFor()
  await page.goBack()
  await button('Войти').waitFor()
  assert.equal(await cards.count(), 0)
  await page.goto(server.origin)
  await credentials(randomUUID())
  await button('Войти').click()
  await shown('Неверная почта или пароль.')
  await credentials(password)
  await button('Войти').click()
  await shown(edited)
  await card(edited).getByText(edited).click()
  assert.equal(await label('Описание').inputValue(), longText)
  await button('Снять срок').click()
  await button('Сохранить').click()
  await group('Без срока').getByText(edited).waitFor()

  await page.clock.setFixedTime(new Date(2026, 11, 31, 23, 59, 59))
  for (const [name, date] of [['Счет', '2026-12-30'], ['Собеседование', '2026-12-31'],
    ['Отправить макет', '2027-01-01'], ['Дизайн', '2027-02-01'], ['Эскиз', '2026-12-25']]) {
    await title().fill(name)
    await button('Описание, срок и статус').click()
    await label('Срок').fill(date)
    await button('Добавить').click()
    await shown(name)
  }
  await card('Эскиз').getByTitle('Завершить').click()
  await done.getByText('Эскиз').waitFor()
  await group('Завтра').getByText('Отправить макет').waitFor()
  assert.equal(await page.getByRole('region').count(), 6)
  assert.ok(await page.getByRole('region').evaluateAll(groups => groups.every(group => {
    const header = group.querySelector('h2')!
    const cards = group.querySelectorAll('article')
    return getComputedStyle(group).borderTopStyle === 'solid'
      && header.querySelector('small')?.textContent === String(cards.length)
      && group.scrollWidth <= group.clientWidth + 1
  })))
  await screenshot('agenda')
  await page.clock.setFixedTime(new Date(2027, 0, 1, 0, 0, 1))
  await group('Сегодня').getByText('Отправить макет').waitFor()
  await button('Канбан').click()
  const select = card('Дизайн').getByRole('combobox')
  await select.focus()
  await page.keyboard.press('ArrowDown')
  await working.getByText('Дизайн').waitFor()
  await screenshot('kanban')
  console.log('Повторный вход, шесть групп, смена года и клавиатура - OK')

  await page.clock.setFixedTime(new Date())
  await group('К выполнению').waitFor()
  await page.setViewportSize({ width: 375, height: 812 })
  assert.ok(await button('Добавить').evaluate(el => el.clientWidth >= el.scrollWidth))
  await title().fill(longText)
  await title().press('Enter')
  await todo.locator('strong').getByText(longText).waitFor()
  await todo.locator('article').filter({ has: page.locator('strong', { hasText: longText }) }).getByRole('combobox').selectOption('Готово')
  await done.getByText(longText).waitFor()
  await screenshot('mobile-board')
  await button('Агенда').click()
  await screenshot('mobile-agenda')
  await card('Дизайн').getByText('Дизайн').click()
  await label('Срок').fill(tomorrow)
  await screenshot('mobile-editor')
  await page.keyboard.press('Escape')
  await dialog.waitFor({ state: 'hidden' })
  await scrollFree()
  await failNext()
  await page.reload()
  await shown('Повторить')
  assert.equal(await page.getByText('Пока нет задач').count(), 0)
  await button('Повторить').click()
  await shown(edited)
  const count = await cards.count()
  for (let i = count; i > 0; i--) {
    await cards.first().getByTitle('Удалить задачу').click()
    await button('Удалить').click()
    await cards.nth(i - 1).waitFor({ state: 'detached' })
  }
  await shown('Пока нет задач')
  await title().fill('Истечение сеанса')
  await title().press('Enter')
  await shown('Истечение сеанса')
  const db = new DatabaseSync(join(server.directory, 'tracker.sqlite'))
  db.exec('UPDATE session SET expiresAt = 1')
  db.close()
  await button('Завершить').click()
  await shown('Сеанс завершен. Войдите снова.')
  assert.equal(await cards.count(), 0)
  await screenshot('mobile-login')
  assert.deepEqual(errors, [])
  console.log('Узкий экран, удаление последней задачи, истечение сеанса, консоль - OK')
} finally {
  await page.context().close()
  await server.close()
}
