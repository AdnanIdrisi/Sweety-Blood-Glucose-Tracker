import request from 'supertest';
import jwt from 'jsonwebtoken';
import app from '../src/app.js';
import prisma from '../src/config/database.js';
import env from '../src/config/env.js';

describe('Authentication API (/api/v1/auth)', () => {
  const sampleUser = {
    name: 'Aarav Sharma',
    email: 'aarav@example.com',
    password: 'Password123',
  };

  beforeEach(async () => {
    await prisma.user.deleteMany();
  });

  afterAll(async () => {
    await prisma.user.deleteMany();
    await prisma.$disconnect();
  });

  describe('POST /api/v1/auth/register', () => {
    it('registers a new user, hashes password, and omits password from response', async () => {
      const res = await request(app).post('/api/v1/auth/register').send(sampleUser);

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.data.user.email).toBe(sampleUser.email);
      expect(res.body.data.user.name).toBe(sampleUser.name);
      expect(res.body.data.user.password).toBeUndefined();

      const dbUser = await prisma.user.findUnique({ where: { email: sampleUser.email } });
      expect(dbUser).not.toBeNull();
      expect(dbUser.password).not.toBe(sampleUser.password);
      expect(dbUser.password.startsWith('$2')).toBe(true);
    });

    it('rejects duplicate email registration with 409', async () => {
      await request(app).post('/api/v1/auth/register').send(sampleUser);

      const res = await request(app).post('/api/v1/auth/register').send(sampleUser);

      expect(res.status).toBe(409);
      expect(res.body.success).toBe(false);
    });

    it('rejects invalid input with 400 and field errors', async () => {
      const res = await request(app).post('/api/v1/auth/register').send({
        name: '',
        email: 'not-an-email',
        password: '123',
      });

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
      expect(Array.isArray(res.body.errors)).toBe(true);
      expect(res.body.errors.length).toBeGreaterThanOrEqual(3);
    });
  });

  describe('POST /api/v1/auth/login', () => {
    beforeEach(async () => {
      await request(app).post('/api/v1/auth/register').send(sampleUser);
    });

    it('logs in with valid credentials and sets an HTTP-only JWT cookie', async () => {
      const res = await request(app).post('/api/v1/auth/login').send({
        email: sampleUser.email,
        password: sampleUser.password,
      });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.user.email).toBe(sampleUser.email);
      expect(res.body.data.user.password).toBeUndefined();

      const setCookie = res.headers['set-cookie'];
      expect(setCookie).toBeDefined();
      expect(setCookie[0]).toContain('token=');
      expect(setCookie[0]).toContain('HttpOnly');
    });

    it('rejects incorrect password with generic 401 message', async () => {
      const res = await request(app).post('/api/v1/auth/login').send({
        email: sampleUser.email,
        password: 'WrongPassword',
      });

      expect(res.status).toBe(401);
      expect(res.body.success).toBe(false);
      expect(res.body.message).toBe('Invalid email or password.');
    });
  });

  describe('GET /api/v1/auth/me & POST /api/v1/auth/logout', () => {
    it('rejects missing authentication cookie with 401', async () => {
      const res = await request(app).get('/api/v1/auth/me');

      expect(res.status).toBe(401);
      expect(res.body.success).toBe(false);
    });

    it('rejects invalid JWT cookie with 401', async () => {
      const res = await request(app)
        .get('/api/v1/auth/me')
        .set('Cookie', ['token=not.a.valid.jwt']);

      expect(res.status).toBe(401);
      expect(res.body.success).toBe(false);
    });

    it('rejects expired JWT cookie with 401', async () => {
      const expiredToken = jwt.sign({ userId: '00000000-0000-0000-0000-000000000000' }, env.jwtSecret, {
        expiresIn: -10,
      });

      const res = await request(app)
        .get('/api/v1/auth/me')
        .set('Cookie', [`token=${expiredToken}`]);

      expect(res.status).toBe(401);
      expect(res.body.success).toBe(false);
    });

    it('returns current user for valid session and clears cookie on logout', async () => {
      const agent = request.agent(app);
      await agent.post('/api/v1/auth/register').send(sampleUser);
      await agent.post('/api/v1/auth/login').send({
        email: sampleUser.email,
        password: sampleUser.password,
      });

      const meRes = await agent.get('/api/v1/auth/me');
      expect(meRes.status).toBe(200);
      expect(meRes.body.data.user.email).toBe(sampleUser.email);
      expect(meRes.body.data.user.password).toBeUndefined();

      const logoutRes = await agent.post('/api/v1/auth/logout');
      expect(logoutRes.status).toBe(200);
      expect(logoutRes.body.success).toBe(true);

      const meAfterLogout = await agent.get('/api/v1/auth/me');
      expect(meAfterLogout.status).toBe(401);
    });
  });
});
