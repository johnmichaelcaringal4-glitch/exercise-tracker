require('dotenv').config();

const express = require('express');
const cors = require('cors');
const crypto = require('crypto');

const app = express();
const port = process.env.PORT || 3000;

app.use(cors());
app.use(express.urlencoded({ extended: false }));
app.use(express.json());

app.use(express.static(__dirname + '/public'));
app.use('/public', express.static(__dirname + '/public'));

app.get('/', function(req, res) {
  res.sendFile(__dirname + '/views/index.html');
});

const users = [];

app.post('/api/users', function(req, res) {
  const username = req.body.username;

  if (!username || typeof username !== 'string') {
    return res.json({ error: 'Username is required' });
  }

  const newUser = {
    username: username,
    _id: crypto.randomBytes(12).toString('hex'),
    exercises: []
  };

  users.push(newUser);

  res.json({
    username: newUser.username,
    _id: newUser._id
  });
});

app.get('/api/users', function(req, res) {
  res.json(users.map(function(user) {
    return {
      username: user.username,
      _id: user._id
    };
  }));
});

app.post('/api/users/:_id/exercises', function(req, res) {
  const user = users.find(
    item => item._id === req.params._id
  );

  if (!user) {
    return res.json({ error: 'User not found' });
  }

  const description = req.body.description;
  const duration = Number(req.body.duration);

  const date = req.body.date
    ? new Date(req.body.date)
    : new Date();

  if (
    typeof description !== 'string' ||
    !description.trim() ||
    !req.body.duration ||
    !Number.isFinite(duration) ||
    duration <= 0 ||
    isNaN(date.getTime())
  ) {
    return res.json({ error: 'Invalid exercise data' });
  }

  const exercise = {
    description: description,
    duration: duration,
    date: date
  };

  user.exercises.push(exercise);

  res.json({
    username: user.username,
    description: exercise.description,
    duration: exercise.duration,
    date: exercise.date.toDateString(),
    _id: user._id
  });
});

app.get('/api/users/:_id/logs', function(req, res) {
  const user = users.find(
    item => item._id === req.params._id
  );

  if (!user) {
    return res.json({ error: 'User not found' });
  }

  let log = [...user.exercises];

  const { from, to, limit } = req.query;

  if (from) {
    const fromDate = new Date(from);

    log = log.filter(
      exercise => exercise.date >= fromDate
    );
  }

  if (to) {
    const toDate = new Date(to);
    toDate.setUTCHours(23, 59, 59, 999);

    log = log.filter(
      exercise => exercise.date <= toDate
    );
  }

  if (limit !== undefined) {
    const max = Number(limit);

    if (Number.isInteger(max) && max >= 0) {
      log = log.slice(0, max);
    }
  }

  res.json({
    username: user.username,
    count: log.length,
    _id: user._id,
    log: log.map(function(exercise) {
      return {
        description: exercise.description,
        duration: exercise.duration,
        date: exercise.date.toDateString()
      };
    })
  });
});

app.listen(port, function() {
  console.log('Your app is listening on port ' + port);
});