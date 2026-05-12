import { Router } from 'express';
import { z } from 'zod';
import { AppDataSource } from '../data-source';
import { Food } from '../entities/Food';
import { Order } from '../entities/Order';
import { OrderItem } from '../entities/OrderItem';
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
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id < 1) {
    return res.status(400).json({ error: 'Invalid partner id' });
  }

  const partnerRepo = AppDataSource.getRepository(Partner);
  const exists = await partnerRepo.exists({ where: { id } });
  if (!exists) return res.status(404).json({ error: 'Partner not found' });

  try {
    await AppDataSource.transaction(async (manager) => {
      const foods = await manager.find(Food, { where: { partnerId: id }, select: ['id'] });
      const foodIds = foods.map((f) => f.id);
      if (foodIds.length > 0) {
        await manager
          .createQueryBuilder()
          .delete()
          .from(OrderItem)
          .where('foodId IN (:...foodIds)', { foodIds })
          .execute();
      }

      const orderRepo = manager.getRepository(Order);
      const itemRepo = manager.getRepository(OrderItem);
      const orders = await orderRepo.find({ select: ['id'] });
      for (const o of orders) {
        const remaining = await itemRepo.count({ where: { orderId: o.id } });
        if (remaining === 0) {
          await orderRepo.delete({ id: o.id });
        }
      }

      await manager.getRepository(Food).delete({ partnerId: id });
      await manager.delete(Partner, { id });
    });
    return res.status(204).send();
  } catch (err) {
    console.error('Partner delete failed:', err);
    return res.status(500).json({ error: 'Failed to delete partner' });
  }
});

export default router;
