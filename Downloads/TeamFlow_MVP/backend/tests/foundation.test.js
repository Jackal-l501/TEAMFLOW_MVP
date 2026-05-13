const request = require('supertest');
const app = require('../index');

describe('Foundation API', () => {
  describe('GET /health', () => {
    it('should return 200 OK with status and timestamp', async () => {
      const res = await request(app).get('/health');
      expect(res.statusCode).toEqual(200);
      expect(res.body).toHaveProperty('status', 'OK');
      expect(res.body).toHaveProperty('timestamp');
    });
  });

  describe('GET /', () => {
    it('should return a greeting', async () => {
      const res = await request(app).get('/');
      expect(res.statusCode).toEqual(200);
      expect(res.text).toEqual('TeamFlow API is running');
    });
  });
});
