import { Router } from 'express';
import { z } from 'zod';
import { AppDataSource } from '../data-source';
import { Partner } from '../entities/Partner';
import { requireAuth } from '../middleware/auth';

const router = Router();

const partnerSchema = z.object({
  name: z.string().min(1),
  address: z.string().min(1),
  taxNumber: z.string().min(1),
  phone: z.string().min(1),
});

router.get('/', async (_req, res) => {
  const repo = AppDataSource.getRepository(Partner);
  const partners = await repo.find({ order: { id: 'ASC' } });
  res.json(partners);
});

router.get('/:id', async (req, res) => {
  const repo = AppDataSource.getRepository(Partner);
  const partner = await repo.findOne({ where: { id: Number(req.params.id) }, relations: { foods: true } });
  if (!partner) return res.status(404).json({ error: 'Partner not found' });
  return res.json(partner);
});

router.post('/', requireAuth, async (req, res) => {
  const parsed = partnerSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'Invalid input', issues: parsed.error.issues });
  const repo = AppDataSource.getRepository(Partner);
  const partner = await repo.save(repo.create(parsed.data));
  return res.status(201).json(partner);
});

router.put('/:id', requireAuth, async (req, res) => {
  const parsed = partnerSchema.partial().safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'Invalid input' });
  const repo = AppDataSource.getRepository(Partner);
  const partner = await repo.findOne({ where: { id: Number(req.params.id) } });
  if (!partner) return res.status(404).json({ error: 'Partner not found' });
  Object.assign(partner, parsed.data);
  await repo.save(partner);
  return res.json(partner);
});

router.delete('/:id', requireAuth, async (req, res) => {
  const repo = AppDataSource.getRepository(Partner);
  const result = await repo.delete({ id: Number(req.params.id) });
  if (!result.affected) return res.status(404).json({ error: 'Partner not found' });
  return res.status(204).send();
});

export default router;
