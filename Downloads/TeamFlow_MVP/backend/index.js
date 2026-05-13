const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const cors = require('cors');
const { query } = require('./db');

const app = express();
const port = process.env.PORT || 3000;
const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key';

// Middleware
app.use(cors()); // Enable CORS for all routes
app.use(express.json());

// Authentication Middleware
const authenticateToken = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    return res.status(401).json({ error: 'Access token required' });
  }

  jwt.verify(token, JWT_SECRET, (err, decoded) => {
    if (err) {
      return res.status(403).json({ error: 'Invalid or expired token' });
    }
    req.userId = decoded.userId;
    next();
  });
};

// Helper to escape single quotes for SQLite
const sanitize = (str) => {
  if (typeof str !== 'string') return str;
  return str.replace(/'/g, "''");
};

app.get('/health', (req, res) => {
  res.status(200).json({ status: 'OK', timestamp: new Date().toISOString() });
});

// User Registration
app.post('/api/auth/register', async (req, res) => {
  const { username, email, password } = req.body;

  if (!username || !email || !password) {
    return res.status(400).json({ error: 'Missing required fields' });
  }

  try {
    const passwordHash = await bcrypt.hash(password, 10);
    const safeUsername = sanitize(username);
    const safeEmail = sanitize(email);
    
    const result = query(`INSERT INTO users (username, email, password_hash) VALUES ('${safeUsername}', '${safeEmail}', '${passwordHash}') RETURNING id, username, email`);
    const newUser = result[0];
    const token = jwt.sign({ userId: newUser.id }, JWT_SECRET, { expiresIn: '1h' });
    res.status(201).json({ token, user: newUser });
  } catch (error) {
    if (error.message && error.message.includes('UNIQUE constraint failed')) {
      return res.status(400).json({ error: 'Username or email already exists' });
    }
    throw error; // Let the error handler catch it
  }
});

// User Login
app.post('/api/auth/login', async (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({ error: 'Missing required fields' });
  }

  try {
    const safeEmail = sanitize(email);
    const users = query(`SELECT * FROM users WHERE email = '${safeEmail}'`);
    if (users.length === 0) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    const user = users[0];
    const isMatch = await bcrypt.compare(password, user.password_hash);

    if (!isMatch) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    const token = jwt.sign({ userId: user.id }, JWT_SECRET, { expiresIn: '1h' });
    res.json({ token, user: { id: user.id, username: user.username, email: user.email } });
  } catch (error) {
    throw error; // Let the error handler catch it
  }
});

// Task CRUD Operations

// List all tasks for the authenticated user
app.get('/api/tasks', authenticateToken, async (req, res) => {
  try {
    const tasks = query(`SELECT * FROM user_tasks WHERE assigned_user_id = ${req.userId}`);
    res.json(tasks);
  } catch (error) {
    throw error;
  }
});

// Create a new task
app.post('/api/tasks', authenticateToken, async (req, res) => {
  const { title, description } = req.body;

  if (!title) {
    return res.status(400).json({ error: 'Title is required' });
  }

  try {
    const safeTitle = sanitize(title);
    const safeDescription = sanitize(description || '');
    
    const result = query(`INSERT INTO user_tasks (title, description, assigned_user_id, status) VALUES ('${safeTitle}', '${safeDescription}', ${req.userId}, 'todo') RETURNING *`);
    res.status(201).json(result[0]);
  } catch (error) {
    throw error;
  }
});

// Update an existing task
app.put('/api/tasks/:id', authenticateToken, async (req, res) => {
  const { id } = req.params;
  const { title, description, status } = req.body;

  try {
    // Check if task exists and belongs to the user
    const tasks = query(`SELECT * FROM user_tasks WHERE id = ${id} AND assigned_user_id = ${req.userId}`);
    if (tasks.length === 0) {
      return res.status(404).json({ error: 'Task not found' });
    }

    let updateFields = [];
    if (title !== undefined) updateFields.push(`title = '${sanitize(title)}'`);
    if (description !== undefined) updateFields.push(`description = '${sanitize(description)}'`);
    if (status !== undefined) updateFields.push(`status = '${sanitize(status)}'`);
    updateFields.push(`updated_at = CURRENT_TIMESTAMP`);

    const result = query(`UPDATE user_tasks SET ${updateFields.join(', ')} WHERE id = ${id} RETURNING *`);
    res.json(result[0]);
  } catch (error) {
    throw error;
  }
});

// Delete a task
app.delete('/api/tasks/:id', authenticateToken, async (req, res) => {
  const { id } = req.params;

  try {
    // Check if task exists and belongs to the user
    const tasks = query(`SELECT * FROM user_tasks WHERE id = ${id} AND assigned_user_id = ${req.userId}`);
    if (tasks.length === 0) {
      return res.status(404).json({ error: 'Task not found' });
    }

    query(`DELETE FROM user_tasks WHERE id = ${id}`);
    res.status(204).end();
  } catch (error) {
    throw error;
  }
});

app.get('/', (req, res) => {
  res.send('TeamFlow API is running');
});

// Generic Error Handling Middleware
app.use((err, req, res, next) => {
  console.error('Unhandled Error:', err);
  res.status(err.status || 500).json({
    error: err.message || 'Internal server error'
  });
});

if (require.main === module) {
  app.listen(port, '0.0.0.0', () => {
    console.log(`Server listening on http://0.0.0.0:${port}`);
  });
}

module.exports = app;
