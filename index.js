const express = require('express');
const cors = require('cors');
const path = require('path');
const { randomBytes } = require('crypto');

const app = express();

app.use(cors());
app.use(express.urlencoded({ extended: false }));
app.use(express.json());

const users = [];
const exercises = [];

const createId = () => randomBytes(12).toString('hex');

function parseLocalDate(dateString) {
  if (!dateString) return new Date();

  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateString);
  if (!match) return null;

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);

  const date = new Date(year, month - 1, day);

  if (
    date.getFullYear() !== year ||
    date.getMonth() !== month - 1 ||
    date.getDate() !== day
  ) {
    return null;
  }

  return date;
}

app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'views', 'index.html'));
});

app.post('/api/users', (req, res) => {
  const username = req.body.username?.trim();

  if (!username) {
    return res.status(400).json({ error: 'username is required' });
  }

  const newUser = {
    username,
    _id: createId()
  };

  users.push(newUser);
  res.json(newUser);
});

app.get('/api/users', (req, res) => {
  res.json(users);
});

app.post('/api/users/:_id/exercises', (req, res) => {
  const user = users.find(u => u._id === req.params._id);

  if (!user) {
    return res.status(404).json({ error: 'user not found' });
  }

  const description = req.body.description?.trim();
  const duration = Number(req.body.duration);

  if (!description || !Number.isFinite(duration)) {
    return res.status(400).json({ error: 'description and duration are required' });
  }

  let date;
  if (req.body.date && req.body.date.trim() !== '') {
    date = parseLocalDate(req.body.date.trim());
    if (!date) {
      return res.status(400).json({ error: 'invalid date' });
    }
  } else {
    date = new Date();
  }

  const newExercise = {
    userId: user._id,
    description,
    duration,
    date
  };

  exercises.push(newExercise);

  res.json({
    username: user.username,
    description: newExercise.description,
    duration: newExercise.duration,
    date: newExercise.date.toDateString(),
    _id: user._id
  });
});

app.get('/api/users/:_id/logs', (req, res) => {
  const user = users.find(u => u._id === req.params._id);

  if (!user) {
    return res.status(404).json({ error: 'user not found' });
  }

  let userLogs = exercises.filter(ex => ex.userId === user._id);

  if (req.query.from) {
    const fromDate = parseLocalDate(req.query.from);
    if (fromDate) {
      fromDate.setHours(0, 0, 0, 0);
      userLogs = userLogs.filter(ex => ex.date >= fromDate);
    }
  }

  if (req.query.to) {
    const toDate = parseLocalDate(req.query.to);
    if (toDate) {
      toDate.setHours(23, 59, 59, 999);
      userLogs = userLogs.filter(ex => ex.date <= toDate);
    }
  }

  if (req.query.limit) {
    const limit = parseInt(req.query.limit, 10);
    if (!isNaN(limit)) {
      userLogs = userLogs.slice(0, limit);
    }
  }

  const log = userLogs.map(ex => ({
    description: ex.description,
    duration: ex.duration,
    date: ex.date.toDateString()
  }));

  res.json({
    username: user.username,
    count: log.length,
    _id: user._id,
    log
  });
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Listening on port ${PORT}`);
});