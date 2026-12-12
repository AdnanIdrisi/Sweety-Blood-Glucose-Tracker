import request from 'supertest';
import app from '../src/app.js';
import prisma from '../src/config/database.js';

describe('Doctor Role & Assigned Patient Reports (/api/v1/doctor)', () => {
  let doctorAgent;
  let patientAgent;
  let patientId;
  let unassignedPatientId;

  beforeEach(async () => {
    await prisma.doctorPatient.deleteMany();
    await prisma.glucoseReading.deleteMany();
    await prisma.user.deleteMany();

    doctorAgent = request.agent(app);
    await doctorAgent.post('/api/v1/auth/register').send({
      name: 'Dr. Meera',
      email: 'doctor@example.com',
      password: 'Password123',
      role: 'DOCTOR',
    });
    await doctorAgent.post('/api/v1/auth/login').send({
      email: 'doctor@example.com',
      password: 'Password123',
    });

    patientAgent = request.agent(app);
    const pReg = await patientAgent.post('/api/v1/auth/register').send({
      name: 'Patient One',
      email: 'patient1@example.com',
      password: 'Password123',
      role: 'PATIENT',
    });
    patientId = pReg.body.data.user.id;
    await patientAgent.post('/api/v1/auth/login').send({
      email: 'patient1@example.com',
      password: 'Password123',
    });

    const p2Reg = await request(app).post('/api/v1/auth/register').send({
      name: 'Patient Two',
      email: 'patient2@example.com',
      password: 'Password123',
    });
    unassignedPatientId = p2Reg.body.data.user.id;
  });

  it('blocks patient accounts from accessing doctor endpoints with 403', async () => {
    const res = await patientAgent.get('/api/v1/doctor/patients');
    expect(res.status).toBe(403);
  });

  it('assigns a patient by email, lists assigned patients, and unassigns', async () => {
    const assignRes = await doctorAgent.post('/api/v1/doctor/patients').send({
      email: 'patient1@example.com',
    });
    expect(assignRes.status).toBe(201);
    expect(assignRes.body.data.patient.email).toBe('patient1@example.com');

    const dupRes = await doctorAgent.post('/api/v1/doctor/patients').send({
      email: 'patient1@example.com',
    });
    expect(dupRes.status).toBe(409);

    const listRes = await doctorAgent.get('/api/v1/doctor/patients');
    expect(listRes.status).toBe(200);
    expect(listRes.body.data.patients).toHaveLength(1);
    expect(listRes.body.data.patients[0].id).toBe(patientId);

    const delRes = await doctorAgent.delete(`/api/v1/doctor/patients/${patientId}`);
    expect(delRes.status).toBe(200);

    const afterDel = await doctorAgent.get('/api/v1/doctor/patients');
    expect(afterDel.body.data.patients).toHaveLength(0);
  });

  it('allows doctor to view reports for assigned patient and blocks unassigned patient', async () => {
    await patientAgent.post('/api/v1/readings').send({
      date: '2026-10-15',
      slot: 'MORNING',
      value: 105,
    });
    await patientAgent.post('/api/v1/readings').send({
      date: '2026-10-15',
      slot: 'AFTER_LUNCH',
      value: 145,
    });

    await doctorAgent.post('/api/v1/doctor/patients').send({
      email: 'patient1@example.com',
    });

    const daily = await doctorAgent.get(
      `/api/v1/doctor/patients/${patientId}/reports/daily?date=2026-10-15`
    );
    expect(daily.status).toBe(200);
    expect(daily.body.data.stats).toEqual({
      highest: 145,
      lowest: 105,
      average: 125,
      count: 2,
    });

    const mtd = await doctorAgent.get(
      `/api/v1/doctor/patients/${patientId}/reports/month-to-date?date=2026-10-15`
    );
    expect(mtd.status).toBe(200);
    expect(mtd.body.data.stats.count).toBe(2);

    const trend = await doctorAgent.get(
      `/api/v1/doctor/patients/${patientId}/reports/monthly-trend?month=2026-10`
    );
    expect(trend.status).toBe(200);
    expect(trend.body.data.readings).toHaveLength(2);

    const blocked = await doctorAgent.get(
      `/api/v1/doctor/patients/${unassignedPatientId}/reports/daily?date=2026-10-15`
    );
    expect(blocked.status).toBe(403);
  });
});
