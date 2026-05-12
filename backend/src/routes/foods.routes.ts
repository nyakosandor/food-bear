import { Router } from 'express';
import { z } from 'zod';
import { AppDataSource } from '../data-source';
import { Food } from '../entities/Food';
import { Partner } from '../entities/Partner';
import { requireAuth } from '../middleware/auth';

const router = Router();

const foodSchema = z.object({
  name: z.string().min(1),
  photoUrl: z.string().url().or(z.literal('')).optional(),
  price: z.number().nonnegative(),
  partnerId: z.number().int().positive(),
});

router.get('/', async (req, res) => {
  const repo = AppDataSource.getRepository(Food);
  const where = req.query.partnerId ? { partnerId: Number(req.query.partnerId) } : {};
  const foods = await repo.find({ where, order: { id: 'ASC' } });
  res.json(foods);
});

router.get('/:id', async (req, res) => {
  const repo = AppDataSource.getRepository(Food);
  const food = await repo.findOne({ where: { id: Number(req.params.id) } });
  if (!food) return res.status(404).json({ error: 'Food not found' });
  return res.json(food);
});

router.post('/', requireAuth, async (req, res) => {
  const parsed = foodSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'Invalid input', issues: parsed.error.issues });
  const partnerRepo = AppDataSource.getRepository(Partner);
  const partner = await partnerRepo.findOne({ where: { id: parsed.data.partnerId } });
  if (!partner) return res.status(400).json({ error: 'Partner not found' });
  const repo = AppDataSource.getRepository(Food);
  const food = await repo.save(
    repo.create({
      name: parsed.data.name,
      photoUrl: parsed.data.photoUrl ?? '',
      price: parsed.data.price,
      partnerId: parsed.data.partnerId,
    }),
  );
  const saved = await repo.findOne({ where: { id: food.id } });
  return res.status(201).json(saved);
});

router.put('/:id', requireAuth, async (req, res) => {
  const parsed = foodSchema.partial().safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'Invalid input' });
  const repo = AppDataSource.getRepository(Food);
  const food = await repo.findOne({ where: { id: Number(req.params.id) } });
  if (!food) return res.status(404).json({ error: 'Food not found' });
  Object.assign(food, parsed.data);
  await repo.save(food);
  const saved = await repo.findOne({ where: { id: food.id } });
  return res.json(saved);
});

router.delete('/:id', requireAuth, async (req, res) => {
  const repo = AppDataSource.getRepository(Food);
  const result = await repo.delete({ id: Number(req.params.id) });
  if (!result.affected) return res.status(404).json({ error: 'Food not found' });
  return res.status(204).send();
});

export default router;
