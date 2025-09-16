// server.js — Генерация уровня Zip-игры один раз в день

const express = require('express');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;

// Убедимся, что есть папка для хранения уровней
const DATA_DIR = path.join(__dirname, 'data');
if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR);
}

// Размер сетки
const SIZE = 5;
const TOTAL_CELLS = SIZE * SIZE;

// Генератор пути через все клетки
function generatePath(size) {
    const total = size * size;
    let path = [];
    let start = Math.floor(Math.random() * total);
    path.push(start);

    function getNeighbors(idx) {
        const row = Math.floor(idx / size);
        const col = idx % size;
        const neighbors = [];
        if (row > 0) neighbors.push(idx - size);
        if (row < size - 1) neighbors.push(idx + size);
        if (col > 0) neighbors.push(idx - 1);
        if (col < size - 1) neighbors.push(idx + 1);
        return neighbors.filter(n => !path.includes(n));
    }

    while (path.length < total) {
        const current = path[path.length - 1];
        const neighbors = getNeighbors(current).sort(() => Math.random() - 0.5);
        if (neighbors.length === 0) break;
        path.push(neighbors[0]);
    }

    return path.length === total ? path : generatePath(size);
}

// Генерация стен
function generateWalls(path, wallCount = Math.floor(TOTAL_CELLS * 0.15)) {
    const walls = new Set();
    while (walls.size < wallCount) {
        const cell = Math.floor(Math.random() * TOTAL_CELLS);
        const dir = Math.random() > 0.5 ? 'V' : 'H'; // V = вертикаль, H = горизонталь
        walls.add(`${cell}-${dir}`);
    }
    return Array.from(walls);
}

// Генерация чисел (1, 2, 3, 4)
function generateNumbers(path) {
    const numbers = {};
    const step = Math.floor(TOTAL_CELLS / 4);
    for (let i = 0; i < 4; i++) {
        const pos = i * step;
        if (pos < path.length) {
            numbers[path[pos]] = i + 1;
        }
    }
    return numbers;
}

// Получить файл для сегодняшнего уровня
function getTodayFilePath() {
    const today = new Date().toDateString(); // "Mon Apr 07 2025"
    return path.join(DATA_DIR, `level_${today.replace(/ /g, '_')}.json`);
}

// Проверить, существует ли уровень на сегодня
function getTodaysLevel() {
    const filePath = getTodayFilePath();
    if (fs.existsSync(filePath)) {
        const data = fs.readFileSync(filePath, 'utf8');
        return JSON.parse(data);
    } else {
        // Генерируем новый уровень
        const path = generatePath(SIZE);
        const numbers = generateNumbers(path);
        const walls = generateWalls(path);

        const level = { size: SIZE, numbers, walls };

        // Сохраняем
        fs.writeFileSync(filePath, JSON.stringify(level, null, 2));

        console.log('Сгенерирован новый уровень:', new Date().toDateString());
        return level;
    }
}

// Маршрут: получить уровень
app.get('/level', (req, res) => {
    try {
        const level = getTodaysLevel();
        res.json(level);
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Не удалось сгенерировать уровень' });
    }
});

// Маршрут: проверка (для теста)
app.get('/', (req, res) => {
    res.send(`
    <h1>Zip Game Server</h1>
    <p>✅ Сервер работает!</p>
    <p><a href="/level">Посмотреть сегодняшний уровень</a></p>
  `);
});

// Запуск сервера
app.listen(PORT, () => {
    console.log(`🚀 Сервер запущен на порту ${PORT}`);
});
