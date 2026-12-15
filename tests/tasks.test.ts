import test from 'node:test'
import assert from 'node:assert/strict'
import { agenda, blank, groups, localDay, type Task } from '../src/tasks.ts'

test('Календарные границы и местное время', () => {
  const evening = new Date(2026, 11, 31, 23, 59, 59)
  assert.equal(localDay(evening), '2026-12-31')
  assert.equal(localDay(evening, 1), '2027-01-01')
  assert.equal(localDay(new Date(2024, 1, 28), 1), '2024-02-29')
  assert.equal(localDay(new Date(2026, 1, 28), 1), '2026-03-01')
  assert.equal(localDay(new Date(2026, 9, 31), 1), '2026-11-01')
})

test('Все группы, порядок дат, завершение и возврат после смены дня', () => {
  const now = new Date(2026, 11, 31, 23, 59, 59)
  const tasks: Task[] = ['2026-12-30', '2027-01-01', null, '2027-02-03', '2027-01-02', '2026-12-31', '2026-12-01', '2026-11-01']
    .map((due, index) => ({ ...blank, title: 'Тест', id: String(index), due }))
  tasks[7].status = 'Готово'
  const result = agenda(tasks, now)
  assert.deepEqual(result.map(s => s.label), groups)
  assert.deepEqual(result.map(s => s.tasks.map(t => t.id)), [['6', '0'], ['5'], ['1'], ['4', '3'], ['2'], ['7']])
  const task = tasks[1]
  task.status = 'Готово'
  assert.equal(agenda([task], now)[0].label, 'Готово')
  task.status = 'В работе'
  assert.equal(agenda([task], now)[0].label, 'Завтра')
  assert.equal(agenda([task], new Date(now.getTime() + 1000))[0].label, 'Сегодня')
  task.due = null
  assert.equal(agenda([task], now)[0].label, 'Без срока')
})
