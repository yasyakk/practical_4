const express = require('express');
const cors = require('cors');

const app = express();
const PORT = 3000;

// Middleware
app.use(express.json({ limit: '1mb' }));
app.use(cors());

// Logger middleware
app.use((req, res, next) => {
    console.log(`${new Date().toLocaleString()} | ${req.method} ${req.url}`);
    next();
});

// Дані зарядних станцій
let chargingStations = [
    {
        id: 1,
        name: "EZS Kyiv Central",
        location: "Київ, вул. Хрещатик, 1",
        chargerCount: 8,
        maxPower: 150,
        availableChargers: 5,
        currentSessions: 3,
        totalEnergy: 12850,
        status: "available",
        chargers: [
            { chargerId: 1, status: "charging" },
            { chargerId: 2, status: "available" },
            { chargerId: 3, status: "available" },
            { chargerId: 4, status: "charging" },
            { chargerId: 5, status: "available" },
            { chargerId: 6, status: "charging" },
            { chargerId: 7, status: "available" },
            { chargerId: 8, status: "available" }
        ]
    },
    {
        id: 2,
        name: "EZS Lviv Energy",
        location: "Львів, просп. Свободи, 15",
        chargerCount: 6,
        maxPower: 120,
        availableChargers: 2,
        currentSessions: 4,
        totalEnergy: 9750,
        status: "busy",
        chargers: [
            { chargerId: 1, status: "charging" },
            { chargerId: 2, status: "charging" },
            { chargerId: 3, status: "available" },
            { chargerId: 4, status: "charging" },
            { chargerId: 5, status: "charging" },
            { chargerId: 6, status: "available" }
        ]
    }
];

// GET всі станції
app.get('/api/charging-stations', (req, res) => {
    const { status, sort } = req.query;

    let result = [...chargingStations];

    if (status) {
        result = result.filter(s => s.status === status);
    }

    if (sort === 'energy') {
        result.sort((a, b) => b.totalEnergy - a.totalEnergy);
    }

    res.status(200).json(result);
});

// GET станція за ID
app.get('/api/charging-stations/:id', (req, res) => {
    const station = chargingStations.find(
        s => s.id === parseInt(req.params.id)
    );

    if (!station) {
        return res.status(404).json({
            error: 'Станцію не знайдено'
        });
    }

    res.status(200).json(station);
});

// GET статус зарядних пристроїв
app.get('/api/charging-stations/:id/chargers', (req, res) => {
    const station = chargingStations.find(
        s => s.id === parseInt(req.params.id)
    );

    if (!station) {
        return res.status(404).json({
            error: 'Станцію не знайдено'
        });
    }

    res.status(200).json({
        station: station.name,
        chargers: station.chargers
    });
});

// POST створити нову станцію
app.post('/api/charging-stations', (req, res) => {
    const {
        name,
        location,
        chargerCount,
        maxPower
    } = req.body;

    if (!name || !location || !chargerCount || !maxPower) {
        return res.status(400).json({
            error: 'Не всі обов’язкові поля заповнені'
        });
    }

    const newStation = {
        id: chargingStations.length + 1,
        name,
        location,
        chargerCount,
        maxPower,
        availableChargers: chargerCount,
        currentSessions: 0,
        totalEnergy: 0,
        status: "available",
        chargers: Array.from({ length: chargerCount }, (_, i) => ({
            chargerId: i + 1,
            status: "available"
        }))
    };

    chargingStations.push(newStation);

    res.status(201).json(newStation);
});

// POST почати зарядну сесію
app.post('/api/charging-stations/:id/start-session', (req, res) => {
    const station = chargingStations.find(
        s => s.id === parseInt(req.params.id)
    );

    if (!station) {
        return res.status(404).json({
            error: 'Станцію не знайдено'
        });
    }

    if (station.availableChargers <= 0) {
        return res.status(400).json({
            error: 'Немає вільних зарядних пристроїв'
        });
    }

    const charger = station.chargers.find(c => c.status === 'available');

    if (charger) {
        charger.status = 'charging';
    }

    station.availableChargers--;
    station.currentSessions++;
    station.status = station.availableChargers === 0 ? 'busy' : 'available';

    res.status(200).json({
        message: 'Зарядну сесію розпочато',
        station
    });
});

// POST завершити зарядну сесію
app.post('/api/charging-stations/:id/stop-session', (req, res) => {
    const station = chargingStations.find(
        s => s.id === parseInt(req.params.id)
    );

    if (!station) {
        return res.status(404).json({
            error: 'Станцію не знайдено'
        });
    }

    if (station.currentSessions <= 0) {
        return res.status(400).json({
            error: 'Немає активних сесій'
        });
    }

    const charger = station.chargers.find(c => c.status === 'charging');

    if (charger) {
        charger.status = 'available';
    }

    station.availableChargers++;
    station.currentSessions--;
    station.totalEnergy += Math.floor(Math.random() * 80) + 20;
    station.status = 'available';

    res.status(200).json({
        message: 'Зарядну сесію завершено',
        station
    });
});

// PUT оновити станцію
app.put('/api/charging-stations/:id', (req, res) => {
    const index = chargingStations.findIndex(
        s => s.id === parseInt(req.params.id)
    );

    if (index === -1) {
        return res.status(404).json({
            error: 'Станцію не знайдено'
        });
    }

    chargingStations[index] = {
        ...chargingStations[index],
        ...req.body,
        id: parseInt(req.params.id)
    };

    res.status(200).json(chargingStations[index]);
});

// DELETE станція
app.delete('/api/charging-stations/:id', (req, res) => {
    const index = chargingStations.findIndex(
        s => s.id === parseInt(req.params.id)
    );

    if (index === -1) {
        return res.status(404).json({
            error: 'Станцію не знайдено'
        });
    }

    const deleted = chargingStations.splice(index, 1);

    res.status(200).json({
        message: 'Станцію видалено',
        station: deleted[0]
    });
});

app.listen(PORT, () => {
    console.log(`🚀 Сервер запущено: http://localhost:${PORT}`);
});
