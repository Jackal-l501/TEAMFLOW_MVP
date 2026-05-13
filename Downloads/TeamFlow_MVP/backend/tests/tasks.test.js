const request = require('supertest');
const app = require('../index');

describe('Tasks API', () => {
  let token;
  let userId;
  const testUser = {
    username: 'taskuser',
    email: 'taskuser@example.com',
    password: 'Password123!'
  };

  beforeAll(async () => {
    // Register and login to get a token
    await request(app).post('/api/auth/register').send(testUser);
    const loginRes = await request(app).post('/api/auth/login').send({
      email: testUser.email,
      password: testUser.password
    });
    token = loginRes.body.token;
    userId = loginRes.body.user.id;
  });

  describe('POST /api/tasks', () => {
    it('should create a new task', async () => {
      const newTask = {
        title: 'Test Task',
        description: 'This is a test task'
      };
      const res = await request(app)
        .post('/api/tasks')
        .set('Authorization', `Bearer ${token}`)
        .send(newTask);
      
      expect(res.statusCode).toEqual(201);
      expect(res.body).toHaveProperty('id');
      expect(res.body.title).toEqual(newTask.title);
      expect(res.body.assigned_user_id).toEqual(userId);
    });

    it('should return 401 if no token provided', async () => {
      const res = await request(app)
        .post('/api/tasks')
        .send({ title: 'Unauthorized Task' });
      expect(res.statusCode).toEqual(401);
    });
  });

  describe('GET /api/tasks', () => {
    it('should list all tasks for the user', async () => {
      const res = await request(app)
        .get('/api/tasks')
        .set('Authorization', `Bearer ${token}`);
      
      expect(res.statusCode).toEqual(200);
      expect(Array.isArray(res.body)).toBeTruthy();
      expect(res.body.length).toBeGreaterThan(0);
    });
  });

  describe('PUT /api/tasks/:id', () => {
    it('should update an existing task', async () => {
      // Create a task first
      const createRes = await request(app)
        .post('/api/tasks')
        .set('Authorization', `Bearer ${token}`)
        .send({ title: 'Task to Update' });
      const taskId = createRes.body.id;

      const updateData = {
        title: 'Updated Title',
        status: 'in-progress'
      };
      const res = await request(app)
        .put(`/api/tasks/${taskId}`)
        .set('Authorization', `Bearer ${token}`)
        .send(updateData);
      
      expect(res.statusCode).toEqual(200);
      expect(res.body.title).toEqual(updateData.title);
      expect(res.body.status).toEqual(updateData.status);
    });

    it('should return 404 for non-existent task or task belonging to another user', async () => {
      const res = await request(app)
        .put('/api/tasks/99999')
        .set('Authorization', `Bearer ${token}`)
        .send({ title: 'Non-existent' });
      expect(res.statusCode).toEqual(404);
    });
  });

  describe('DELETE /api/tasks/:id', () => {
    it('should delete a task', async () => {
       // Create a task first
       const createRes = await request(app)
       .post('/api/tasks')
       .set('Authorization', `Bearer ${token}`)
       .send({ title: 'Task to Delete' });
     const taskId = createRes.body.id;

     const res = await request(app)
       .delete(`/api/tasks/${taskId}`)
       .set('Authorization', `Bearer ${token}`);
     
     expect(res.statusCode).toEqual(204);

     // Verify it's gone
     const checkRes = await request(app)
       .get('/api/tasks')
       .set('Authorization', `Bearer ${token}`);
     const taskIds = checkRes.body.map(t => t.id);
     expect(taskIds).not.toContain(taskId);
    });
  });
});
