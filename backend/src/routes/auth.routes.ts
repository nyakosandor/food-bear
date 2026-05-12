import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import { AppDataSource } from '../data-source';
import { User } from '../entities/User';
import { signToken } from '../middleware/auth';

const router = Router();

const credentialsSchema = z.object({
  username: z.string().min(3).max(64),
  password: z.string().min(6).max(128),
});

router.post('/register', async (req, res) => {
  const parsed = credentialsSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: 'Invalid input', issues: parsed.error.issues });
  }
  const { username, password } = parsed.data;
  const repo = AppDataSource.getRepository(User);

  const existing = await repo.findOne({ where: { username } });
  if (existing) {
    return res.status(409).json({ error: 'Username already taken' });
  }

  const passwordHash = await bcrypt.hash(password, 10);
  const user = await repo.save(repo.create({ username, passwordHash }));
  const token = signToken({ id: user.id, username: user.username });
  return res.status(201).json({ token, user: { id: user.id, username: user.username } });
});

router.post('/login', async (req, res) => {
  const parsed = credentialsSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: 'Invalid input' });
  }
  const { username, password } = parsed.data;
  const repo = AppDataSource.getRepository(User);

  const user = await repo.findOne({ where: { username } });
  if (!user) {
    return res.status(401).json({ error: 'Invalid credentials' });
  }
  const ok = await bcrypt.compare(password, user.passwordHash);
  if (!ok) {
    return res.status(401).json({ error: 'Invalid credentials' });
  }
  const token = signToken({ id: user.id, username: user.username });
  return res.json({ token, user: { id: user.id, username: user.username } });
});

export default router;
