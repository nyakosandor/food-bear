import 'reflect-metadata';
import { AppDataSource } from './data-source';
import { Partner } from './entities/Partner';
import { Food } from './entities/Food';
import { Courier } from './entities/Courier';

async function seed() {
  await AppDataSource.initialize();

  const partnerRepo = AppDataSource.getRepository(Partner);
  const foodRepo = AppDataSource.getRepository(Food);
  const courierRepo = AppDataSource.getRepository(Courier);

  if ((await partnerRepo.count()) > 0) {
    console.log('Database already has data; skipping seed.');
    await AppDataSource.destroy();
    return;
  }

  const gundel = await partnerRepo.save(
    partnerRepo.create({
      name: 'Gundel Étterem',
      address: '1146 Budapest, Gundel Károly út 4.',
      taxNumber: '10802075-2-42',
      phone: '+36 1 889 8100',
    }),
  );

  const nagyi = await partnerRepo.save(
    partnerRepo.create({
      name: 'Nagyi Palacsintázója',
      address: '1011 Budapest, Hattyú utca 16.',
      taxNumber: '12345678-2-41',
      phone: '+36 1 201 5321',
    }),
  );

  const kolevest = await partnerRepo.save(
    partnerRepo.create({
      name: 'Köleves Vendéglő',
      address: '1075 Budapest, Kazinczy utca 41.',
      taxNumber: '23456789-2-42',
      phone: '+36 20 213 5999',
    }),
  );

  const hummusbar = await partnerRepo.save(
    partnerRepo.create({
      name: 'Hummusbar Belváros',
      address: '1052 Budapest, Október 6. utca 19.',
      taxNumber: '34567890-2-41',
      phone: '+36 1 354 0440',
    }),
  );

  const langosBuda = await partnerRepo.save(
    partnerRepo.create({
      name: 'Retro Lángos Büfé',
      address: '1027 Budapest, Margit körút 23.',
      taxNumber: '45678901-2-41',
      phone: '+36 30 555 1234',
    }),
  );

  const pizzaPazzo = await partnerRepo.save(
    partnerRepo.create({
      name: 'Pizza Pazzo',
      address: '1085 Budapest, József körút 35.',
      taxNumber: '56789012-2-42',
      phone: '+36 1 333 7777',
    }),
  );

  await foodRepo.save([
    // Gundel — Hungarian classics
    foodRepo.create({
      name: 'Gulyásleves',
      photoUrl: 'https://images.unsplash.com/photo-1547592180-85f173990554?w=400',
      price: 2890,
      partnerId: gundel.id,
    }),
    foodRepo.create({
      name: 'Marhapörkölt nokedlivel',
      photoUrl: 'https://images.unsplash.com/photo-1546833999-b9f581a1996d?w=400',
      price: 4990,
      partnerId: gundel.id,
    }),
    foodRepo.create({
      name: 'Gundel palacsinta',
      photoUrl: 'https://images.unsplash.com/photo-1519676867240-f03562e64548?w=400',
      price: 2490,
      partnerId: gundel.id,
    }),

    // Nagyi Palacsintázója — pancakes
    foodRepo.create({
      name: 'Nutellás-banános palacsinta',
      photoUrl: 'https://images.unsplash.com/photo-1565299543923-37dd37887442?w=400',
      price: 1490,
      partnerId: nagyi.id,
    }),
    foodRepo.create({
      name: 'Hortobágyi húsos palacsinta',
      photoUrl: 'https://images.unsplash.com/photo-1528207776546-365bb710ee93?w=400',
      price: 1890,
      partnerId: nagyi.id,
    }),
    foodRepo.create({
      name: 'Túrós palacsinta',
      photoUrl: 'https://images.unsplash.com/photo-1567620905732-2d1ec7ab7445?w=400',
      price: 1390,
      partnerId: nagyi.id,
    }),

    // Köleves — comfort food
    foodRepo.create({
      name: 'Töltött káposzta',
      photoUrl: 'https://images.unsplash.com/photo-1604908176997-125f25cc6f3d?w=400',
      price: 3490,
      partnerId: kolevest.id,
    }),
    foodRepo.create({
      name: 'Csirkepaprikás galuskával',
      photoUrl: 'https://images.unsplash.com/photo-1604908554007-fa0db2eb3e2c?w=400',
      price: 3690,
      partnerId: kolevest.id,
    }),
    foodRepo.create({
      name: 'Somlói galuska',
      photoUrl: 'https://images.unsplash.com/photo-1551024506-0bccd828d307?w=400',
      price: 1790,
      partnerId: kolevest.id,
    }),

    // Hummusbar
    foodRepo.create({
      name: 'Klasszikus hummus tál',
      photoUrl: 'https://images.unsplash.com/photo-1561758033-d89a9ad46330?w=400',
      price: 2290,
      partnerId: hummusbar.id,
    }),
    foodRepo.create({
      name: 'Falafel pita',
      photoUrl: 'https://images.unsplash.com/photo-1593504049359-74330189a345?w=400',
      price: 1890,
      partnerId: hummusbar.id,
    }),

    // Retro Lángos
    foodRepo.create({
      name: 'Sajtos-tejfölös lángos',
      photoUrl: 'https://images.unsplash.com/photo-1625944525200-2bbe9893bd1d?w=400',
      price: 1290,
      partnerId: langosBuda.id,
    }),
    foodRepo.create({
      name: 'Fokhagymás lángos',
      photoUrl: 'https://images.unsplash.com/photo-1620207418302-439b387441b0?w=400',
      price: 990,
      partnerId: langosBuda.id,
    }),

    // Pizza Pazzo
    foodRepo.create({
      name: 'Margherita pizza',
      photoUrl: 'https://images.unsplash.com/photo-1604068549290-dea0e4a305ca?w=400',
      price: 2490,
      partnerId: pizzaPazzo.id,
    }),
    foodRepo.create({
      name: 'Magyaros pizza (kolbász, lilahagyma)',
      photoUrl: 'https://images.unsplash.com/photo-1628840042765-356cda07504e?w=400',
      price: 2990,
      partnerId: pizzaPazzo.id,
    }),
  ]);

  await courierRepo.save([
    courierRepo.create({ name: 'Kovács István', capacity: 3, isBusy: false }),
    courierRepo.create({ name: 'Nagy Béla', capacity: 2, isBusy: false }),
    courierRepo.create({ name: 'Szabó Katalin', capacity: 3, isBusy: false }),
    courierRepo.create({ name: 'Tóth Zsófia', capacity: 2, isBusy: false }),
    courierRepo.create({ name: 'Horváth Gábor', capacity: 4, isBusy: false }),
  ]);

  console.log('Seed complete: 6 Hungarian partners, 15 foods, 5 couriers.');
  await AppDataSource.destroy();
}

seed().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
