import 'reflect-metadata';
import { DataSource } from 'typeorm';
import * as dotenv from 'dotenv';
import { Partner } from './entities/Partner';
import { Food } from './entities/Food';
import { Courier } from './entities/Courier';
import { Order } from './entities/Order';
import { OrderItem } from './entities/OrderItem';
import { User } from './entities/User';

dotenv.config();

export const AppDataSource = new DataSource({
  type: 'better-sqlite3',
  database: process.env.DB_PATH || 'foodbear.sqlite',
  synchronize: true,
  logging: false,
  entities: [Partner, Food, Courier, Order, OrderItem, User],
});
