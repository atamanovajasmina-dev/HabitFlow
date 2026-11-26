/* ===== 1. Данные и LocalStorage ===== */
const STORAGE_KEY = 'habitflow_habits';

// Структура: [{ id, name, done: { "2026-11-25": true } }]
let habits = loadHabits();

// Текущий отображаемый месяц (всегда 1-е число)
let current = new Date();
current.setDate(1);

function loadHabits() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];
  } catch (e) {
    return []; // если данные повреждены
  }
}

function saveHabits() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(habits));
}

/* ===== 2. Элементы страницы ===== */
const table = document.getElementById('habitTable');
const monthTitle = document.getElementById('monthTitle');
const habitInput = document.getElementById('habitInput');

/* ===== 3. Вспомогательные функции ===== */

// Дата -> строка "2026-11-25" (по местному времени)
function dateKey(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

// Защита от HTML в названии привычки
function escapeHtml(text) {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}

// Серия: сколько дней подряд выполнено (до сегодня)
function calcStreak(habit) {
  const day = new Date();
  // Если сегодня ещё не отмечено, считаем серию со вчерашнего дня
  if (!habit.done[dateKey(day)]) day.setDate(day.getDate() - 1);

  let streak = 0;
  while (habit.done[dateKey(day)]) {
    streak++;
    day.setDate(day.getDate() - 1);
  }
  return streak;
}
// Процент выполнения за месяц
function calcMonthPercent(habit, year, month, daysInMonth) {
  let count = 0;
  for (let d = 1; d <= daysInMonth; d++) {
    if (habit.done[dateKey(new Date(year, month, d))]) count++;
  }
  return Math.round((count / daysInMonth) * 100);
}
/* ===== 4. Отрисовка таблицы ===== */
function render() {
  const year = current.getFullYear();
  const month = current.getMonth();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const todayKey = dateKey(new Date());

  monthTitle.textContent = current.toLocaleDateString('ru-RU', {
    month: 'long',
    year: 'numeric'
  });

  // Заголовок таблицы
  let html = '<thead><tr><th class="habit-name">Привычка</th>';
  for (let d = 1; d <= daysInMonth; d++) {
    const key = dateKey(new Date(year, month, d));
    html += `<th class="${key === todayKey ? 'today' : ''}">${d}</th>`;
  }
  html += '<th>Серия</th><th>За месяц</th><th></th></tr></thead><tbody>';

  // Если привычек нет
  if (habits.length === 0) {
    html += `<tr><td colspan="${daysInMonth + 4}">Добавь первую привычку выше 👆</td></tr>`;
  }

  // Строки привычек
  habits.forEach(habit => {
    html += `<tr><td class="habit-name">${escapeHtml(habit.name)}</td>`;
    for (let d = 1; d <= daysInMonth; d++) {
      const key = dateKey(new Date(year, month, d));
      const done = habit.done[key] ? 'done' : '';
      html += `<td class="cell ${done}" data-id="${habit.id}" data-date="${key}">${done ? '✓' : ''}</td>`;
    }
    html += `<td class="streak">🔥 ${calcStreak(habit)}</td>`;
    html += `<td class="pct">${calcMonthPercent(habit, year, month, daysInMonth)}%</td>`;
    html += `<td><button class="del-btn" data-del="${habit.id}">✕</button></td></tr>`;
  });

  html += '</tbody>';
  table.innerHTML = html;
}

/* ===== 5. Действия ===== */

// Добавить привычку
function addHabit() {
  const name = habitInput.value.trim();
  if (!name) return;
  habits.push({ id: Date.now(), name: name, done: {} });
  habitInput.value = '';
  saveHabits();
  render();
}

// Отметить / снять отметку
function toggleDay(id, key) {
  const habit = habits.find(h => h.id === id);
  if (!habit) return;
  if (habit.done[key]) delete habit.done[key];
  else habit.done[key] = true;
  saveHabits();
  render();
}

// Удалить привычку
function deleteHabit(id) {
  if (!confirm('Удалить привычку?')) return;
  habits = habits.filter(h => h.id !== id);
  saveHabits();
  render();
}

// Сменить месяц (-1 или +1)
function changeMonth(step) {
  current.setMonth(current.getMonth() + step);
  render();
}

/* ===== 6. Обработчики событий ===== */
document.getElementById('addBtn').addEventListener('click', addHabit);
habitInput.addEventListener('keydown', e => {
  if (e.key === 'Enter') addHabit();
});
document.getElementById('prevMonth').addEventListener('click', () => changeMonth(-1));
document.getElementById('nextMonth').addEventListener('click', () => changeMonth(1));

// Один обработчик на всю таблицу (делегирование событий)
table.addEventListener('click', e => {
  const cell = e.target.closest('.cell');
  if (cell) toggleDay(Number(cell.dataset.id), cell.dataset.date);

  const delBtn = e.target.closest('.del-btn');
  if (delBtn) deleteHabit(Number(delBtn.dataset.del));
});

/* ===== 7. Старт ===== */
render();