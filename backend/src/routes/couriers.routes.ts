import { Router } from 'express';
import { z } from 'zod';
import { AppDataSource } from '../data-source';
import { Courier } from '../entities/Courier';
import { Order } from '../entities/Order';
import { requireAuth } from '../middleware/auth';

const router = Router();

const courierSchema = z.object({
  name: z.string().min(1),
  capacity: z.number().int().positive(),
  isBusy: z.boolean().optional(),
});

router.get('/', async (_req, res) => {
  const repo = AppDataSource.getRepository(Courier);
  const couriers = await repo.find({ order: { id: 'ASC' } });
  res.json(couriers);
});

router.get('/:id', async (req, res) => {
  const repo = AppDataSource.getRepository(Courier);
  const courier = await repo.findOne({ where: { id: Number(req.params.id) } });
  if (!courier) return res.status(404).json({ error: 'Courier not found' });
  return res.json(courier);
});

// Orders currently assigned (not yet delivered) to a specific courier.
router.get('/:id/orders', async (req, res) => {
  const orderRepo = AppDataSource.getRepository(Order);
  const orders = await orderRepo.find({
    where: { courierId: Number(req.params.id) },
    order: { orderedAt: 'ASC' },
  });
  res.json(orders);
});

router.post('/', requireAuth, async (req, res) => {
  const parsed = courierSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'Invalid input', issues: parsed.error.issues });
  const repo = AppDataSource.getRepository(Courier);
  const courier = await repo.save(repo.create({ ...parsed.data, isBusy: parsed.data.isBusy ?? false }));
  return res.status(201).json(courier);
});

router.put('/:id', requireAuth, async (req, res) => {
  const parsed = courierSchema.partial().safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'Invalid input' });
  const repo = AppDataSource.getRepository(Courier);
  const courier = await repo.findOne({ where: { id: Number(req.params.id) } });
  if (!courier) return res.status(404).json({ error: 'Courier not found' });
  Object.assign(courier, parsed.data);
  await repo.save(courier);
  return res.json(courier);
});

router.patch('/:id/busy', requireAuth, async (req, res) => {
  const repo = AppDataSource.getRepository(Courier);
  const courier = await repo.findOne({ where: { id: Number(req.params.id) } });
  if (!courier) return res.status(404).json({ error: 'Courier not found' });
  const isBusy = typeof req.body?.isBusy === 'boolean' ? req.body.isBusy : !courier.isBusy;
  courier.isBusy = isBusy;
  await repo.save(courier);
  return res.json(courier);
});

router.delete('/:id', requireAuth, async (req, res) => {
  const repo = AppDataSource.getRepository(Courier);
  const result = await repo.delete({ id: Number(req.params.id) });
  if (!result.affected) return res.status(404).json({ error: 'Courier not found' });
  return res.status(204).send();
});

export default router;
