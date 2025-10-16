const express = require('express')
const app = express()
const cors = require('cors')
require('dotenv').config()

app.use(cors())
app.use(express.static('public'))
app.use(express.urlencoded({ extended: false }))
app.use(express.json())
app.get('/', (req, res) => {
  res.sendFile(__dirname + '/views/index.html')
});

// In-memory data store
const users = new Map() // id -> { username, _id, log: [ { description, duration, date } ] }

// Simple id generator
const { randomBytes } = require('crypto')
function genId() {
  return randomBytes(8).toString('hex')
}

// Create a new user
app.post('/api/users', (req, res) => {
  const { username } = req.body
  if (!username) return res.status(400).json({ error: 'username required' })

  // create user
  const _id = genId()
  const user = { username, _id, log: [] }
  users.set(_id, user)

  res.json({ username: user.username, _id: user._id })
})

// Get all users
app.get('/api/users', (req, res) => {
  const all = Array.from(users.values()).map(u => ({ username: u.username, _id: u._id }))
  res.json(all)
})

// Add exercise
app.post('/api/users/:_id/exercises', (req, res) => {
  const { _id } = req.params
  const user = users.get(_id)
  if (!user) return res.status(400).json({ error: 'unknown _id' })

  const { description, duration, date } = req.body
  if (!description || !duration) return res.status(400).json({ error: 'description and duration required' })

  const dur = Number(duration)
  if (Number.isNaN(dur)) return res.status(400).json({ error: 'duration must be a number' })

  const when = date ? new Date(date) : new Date()
  if (isNaN(when.getTime())) return res.status(400).json({ error: 'invalid date' })

  const entry = { description, duration: dur, date: when.toDateString() }
  user.log.push(entry)

  res.json({ username: user.username, description: entry.description, duration: entry.duration, date: entry.date, _id: user._id })
})

// Get exercise log with optional from, to, limit
app.get('/api/users/:_id/logs', (req, res) => {
  const { _id } = req.params
  const user = users.get(_id)
  if (!user) return res.status(400).json({ error: 'unknown _id' })

  let { from, to, limit } = req.query
  let log = user.log.slice()

  if (from) {
    const f = new Date(from)
    if (!isNaN(f.getTime())) log = log.filter(e => new Date(e.date) >= f)
  }
  if (to) {
    const t = new Date(to)
    if (!isNaN(t.getTime())) log = log.filter(e => new Date(e.date) <= t)
  }
  if (limit) {
    const l = Number(limit)
    if (!Number.isNaN(l)) log = log.slice(0, l)
  }

  const response = {
    username: user.username,
    count: log.length,
    _id: user._id,
    log: log.map(({ description, duration, date }) => ({ description, duration, date }))
  }

  res.json(response)
})





const listener = app.listen(process.env.PORT || 3000, () => {
  console.log('Your app is listening on port ' + listener.address().port)
})
