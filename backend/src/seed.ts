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
      name: 'Hegyalja Étterem',
      address: '3535 Miskolc, Hegyalja utca 12.',
      taxNumber: '10802075-2-05',
      phone: '+36 46 381 120',
    }),
  );

  const nagyi = await partnerRepo.save(
    partnerRepo.create({
      name: 'Szinvapart Palacsintázó',
      address: '3525 Miskolc, Széchenyi utca 28.',
      taxNumber: '12345678-2-05',
      phone: '+36 46 412 903',
    }),
  );

  const kolevest = await partnerRepo.save(
    partnerRepo.create({
      name: 'Búza tér Vendéglő',
      address: '3525 Miskolc, Búza tér 13.',
      taxNumber: '23456789-2-05',
      phone: '+36 30 213 5999',
    }),
  );

  const hummusbar = await partnerRepo.save(
    partnerRepo.create({
      name: 'Orient Falafel Miskolc',
      address: '3529 Miskolc, Petőfi Sándor utca 6.',
      taxNumber: '34567890-2-05',
      phone: '+36 46 354 044',
    }),
  );

  const langosBuda = await partnerRepo.save(
    partnerRepo.create({
      name: 'Avasi Lángos Büfé',
      address: '3527 Miskolc, Avasalja út 45.',
      taxNumber: '45678901-2-05',
      phone: '+36 30 555 1234',
    }),
  );

  const pizzaPazzo = await partnerRepo.save(
    partnerRepo.create({
      name: 'Piros Pizza Miskolc',
      address: '3530 Miskolc, Szentpáli út 2.',
      taxNumber: '56789012-2-05',
      phone: '+36 46 333 777',
    }),
  );

  await foodRepo.save([
    // Hegyalja Étterem — Hungarian classics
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

    // Szinvapart Palacsintázó — pancakes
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

    // Búza tér Vendéglő — comfort food
    foodRepo.create({
      name: 'Töltött káposzta',
      photoUrl: 'https://images.unsplash.com/photo-1604908176997-125f25cc6f3d?w=400',
      price: 3490,
      partnerId: kolevest.id,
    }),
    foodRepo.create({
      name: 'Csirkepaprikás galuskával',
      photoUrl:
        'https://images.unsplash.com/photo-1598515214211-89d3c73ae83b?w=400&q=80',
      price: 3690,
      partnerId: kolevest.id,
    }),
    foodRepo.create({
      name: 'Somlói galuska',
      photoUrl: 'https://images.unsplash.com/photo-1551024506-0bccd828d307?w=400',
      price: 1790,
      partnerId: kolevest.id,
    }),

    // Orient Falafel Miskolc
    foodRepo.create({
      name: 'Klasszikus hummus tál',
      photoUrl:
        'https://images.unsplash.com/photo-1673960854897-749f9d9ebafc?w=400&q=80',
      price: 2290,
      partnerId: hummusbar.id,
    }),
    foodRepo.create({
      name: 'Falafel pita',
      photoUrl:
        'https://images.unsplash.com/photo-1748955307284-5570601ca41d?w=400&q=80',
      price: 1890,
      partnerId: hummusbar.id,
    }),

    // Avasi Lángos Büfé
    foodRepo.create({
      name: 'Sajtos-tejfölös lángos',
      photoUrl:
        'https://images.unsplash.com/photo-1676700310660-e92d03e259c3?w=400&q=80',
      price: 1290,
      partnerId: langosBuda.id,
    }),
    foodRepo.create({
      name: 'Fokhagymás lángos',
      photoUrl:
        'https://images.unsplash.com/photo-1596522869169-95231d2b6864?w=400&q=80',
      price: 990,
      partnerId: langosBuda.id,
    }),

    // Piros Pizza Miskolc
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

  console.log('Seed complete: 6 Miskolc-area partners, 15 foods, 5 couriers.');
  await AppDataSource.destroy();
}

seed().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
