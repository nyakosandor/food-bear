import { Router } from 'express';
import { Between, In } from 'typeorm';
import { z } from 'zod';
import { AppDataSource } from '../data-source';
import { Order, OrderStatus } from '../entities/Order';
import { OrderItem } from '../entities/OrderItem';
import { Food } from '../entities/Food';
import { Courier } from '../entities/Courier';
import { requireAuth } from '../middleware/auth';

const router = Router();

const orderItemSchema = z.object({
  foodId: z.number().int().positive(),
  quantity: z.number().int().positive(),
});

const orderSchema = z.object({
  customerName: z.string().min(1),
  customerAddress: z.string().min(1),
  items: z.array(orderItemSchema).min(1),
});

router.get('/', async (req, res) => {
  const repo = AppDataSource.getRepository(Order);
  const where: Record<string, unknown> = {};
  if (req.query.status) where.status = String(req.query.status) as OrderStatus;
  if (req.query.courierId) where.courierId = Number(req.query.courierId);
  const orders = await repo.find({
    where,
    order: { orderedAt: 'DESC' },
    relations: { courier: true },
  });
  res.json(orders);
});

// IMPORTANT: more specific routes must come before /:id so they aren't shadowed.
router.get('/stats/daily', async (req, res) => {
  const dateStr = (req.query.date as string) || new Date().toISOString().slice(0, 10);
  const start = new Date(`${dateStr}T00:00:00.000`);
  const end = new Date(`${dateStr}T23:59:59.999`);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) {
    return res.status(400).json({ error: 'Invalid date (expected YYYY-MM-DD)' });
  }

  const repo = AppDataSource.getRepository(Order);
  const delivered = await repo.find({
    where: { status: 'DELIVERED', deliveredAt: Between(start, end) },
  });
  const revenue = delivered.reduce((sum, order) => {
    return sum + (order.items || []).reduce((s, it) => s + it.unitPrice * it.quantity, 0);
  }, 0);
  return res.json({
    date: dateStr,
    deliveredCount: delivered.length,
    revenue: Math.round(revenue * 100) / 100,
  });
});

router.get('/:id', async (req, res) => {
  const repo = AppDataSource.getRepository(Order);
  const order = await repo.findOne({
    where: { id: Number(req.params.id) },
    relations: { courier: true },
  });
  if (!order) return res.status(404).json({ error: 'Order not found' });
  return res.json(order);
});

router.post('/', requireAuth, async (req, res) => {
  const parsed = orderSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'Invalid input', issues: parsed.error.issues });

  const foodIds = parsed.data.items.map((i) => i.foodId);
  const foodRepo = AppDataSource.getRepository(Food);
  const foods = await foodRepo.find({ where: { id: In(foodIds) } });
  const foodMap = new Map(foods.map((f) => [f.id, f]));
  for (const item of parsed.data.items) {
    if (!foodMap.has(item.foodId)) {
      return res.status(400).json({ error: `Food ${item.foodId} not found` });
    }
  }

  const orderRepo = AppDataSource.getRepository(Order);
  const order = orderRepo.create({
    customerName: parsed.data.customerName,
    customerAddress: parsed.data.customerAddress,
    status: 'PENDING',
    items: parsed.data.items.map((it) =>
      Object.assign(new OrderItem(), {
        foodId: it.foodId,
        quantity: it.quantity,
        unitPrice: foodMap.get(it.foodId)!.price,
      }),
    ),
  });
  const saved = await orderRepo.save(order);
  const full = await orderRepo.findOne({ where: { id: saved.id }, relations: { courier: true } });
  return res.status(201).json(full);
});

router.patch('/:id/complete', requireAuth, async (req, res) => {
  const orderRepo = AppDataSource.getRepository(Order);
  const courierRepo = AppDataSource.getRepository(Courier);

  const order = await orderRepo.findOne({ where: { id: Number(req.params.id) } });
  if (!order) return res.status(404).json({ error: 'Order not found' });
  if (order.status === 'DELIVERED') return res.status(400).json({ error: 'Order already delivered' });

  order.status = 'DELIVERED';
  order.deliveredAt = new Date();
  await orderRepo.save(order);

  if (order.courierId) {
    const remaining = await orderRepo.count({
      where: { courierId: order.courierId, status: 'ASSIGNED' },
    });
    if (remaining === 0) {
      const courier = await courierRepo.findOne({ where: { id: order.courierId } });
      if (courier && courier.isBusy) {
        courier.isBusy = false;
        await courierRepo.save(courier);
      }
    }
  }

  const full = await orderRepo.findOne({ where: { id: order.id }, relations: { courier: true } });
  return res.json(full);
});

router.delete('/:id', requireAuth, async (req, res) => {
  const repo = AppDataSource.getRepository(Order);
  const result = await repo.delete({ id: Number(req.params.id) });
  if (!result.affected) return res.status(404).json({ error: 'Order not found' });
  return res.status(204).send();
});

// ---------- Assignment (round-robin over free couriers, respecting capacity) ----------

router.post('/assign', requireAuth, async (_req, res) => {
  const orderRepo = AppDataSource.getRepository(Order);
  const courierRepo = AppDataSource.getRepository(Courier);

  const pending = await orderRepo.find({
    where: { status: 'PENDING' },
    order: { orderedAt: 'ASC' },
  });
  const freeCouriers = await courierRepo.find({
    where: { isBusy: false },
    order: { id: 'ASC' },
  });

  if (freeCouriers.length === 0) {
    return res.status(200).json({
      assigned: [],
      unassigned: pending,
      message: pending.length
        ? 'No free couriers available; orders could not be assigned.'
        : 'No pending orders and no free couriers.',
    });
  }

  // Track per-courier load during this pass (start at 0; they were free).
  const load = new Map<number, number>(freeCouriers.map((c) => [c.id, 0]));
  const updatedCouriers = new Set<number>();
  const assigned: Order[] = [];
  const unassigned: Order[] = [];

  let cursor = 0;
  for (const order of pending) {
    let placed = false;
    // Try each courier once, starting from the cursor (round-robin).
    for (let attempt = 0; attempt < freeCouriers.length; attempt++) {
      const courier = freeCouriers[(cursor + attempt) % freeCouriers.length];
      if ((load.get(courier.id) ?? 0) < courier.capacity) {
        order.courierId = courier.id;
        order.status = 'ASSIGNED';
        await orderRepo.save(order);
        load.set(courier.id, (load.get(courier.id) ?? 0) + 1);
        updatedCouriers.add(courier.id);
        assigned.push(order);
        cursor = (cursor + attempt + 1) % freeCouriers.length;
        placed = true;
        break;
      }
    }
    if (!placed) {
      unassigned.push(order);
    }
  }

  // Mark every courier that picked up at least one order as busy.
  for (const id of updatedCouriers) {
    const courier = freeCouriers.find((c) => c.id === id);
    if (courier) {
      courier.isBusy = true;
      await courierRepo.save(courier);
    }
  }

  const message = unassigned.length
    ? `Could not assign ${unassigned.length} order(s); free couriers are full.`
    : undefined;

  return res.json({ assigned, unassigned, message });
});

export default router;
