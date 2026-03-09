import '../../src/config/env.js';
import { connectDB } from '../../src/config/db.js';
import { Restaurant } from '../../src/models/restaurant.model.js';
import { User, USER_ROLES } from '../../src/models/user.model.js';
import { Task, TASK_CATEGORIES } from '../../src/models/task.model.js';
import { Dish } from '../../src/models/dish.model.js';

async function run() {
  try {
    await connectDB();

    const restaurantCode = 'BOLE-ATLAS';

    const restaurant =
      (await Restaurant.findOne({ code: restaurantCode })) ||
      (await Restaurant.create({
        name: 'Bole Atlas Restaurant',
        code: restaurantCode,
        branches: [{ name: 'Main Branch', location: 'Bole, Addis Ababa' }],
      }));

    const usersToSeed = [
      {
        fullName: 'Network Executive',
        username: 'executive',
        role: USER_ROLES.EXECUTIVE,
      },
      {
        fullName: 'Restaurant Owner',
        username: 'owner',
        role: USER_ROLES.RESTAURANT_OWNER,
      },
      {
        fullName: 'Restaurant Manager',
        username: 'manager',
        role: USER_ROLES.RESTAURANT_MANAGER,
      },
      {
        fullName: 'Floor Supervisor',
        username: 'supervisor',
        role: USER_ROLES.SUPERVISOR,
      },
      {
        fullName: 'Kitchen Manager',
        username: 'kitchen.manager',
        role: USER_ROLES.KITCHEN_MANAGER,
      },
      {
        fullName: 'Inventory Manager',
        username: 'inventory.manager',
        role: USER_ROLES.INVENTORY_MANAGER,
      },
      {
        fullName: 'Senior Waiter',
        username: 'waiter',
        role: USER_ROLES.WAITER,
      },
      {
        fullName: 'Head Barista',
        username: 'barista',
        role: USER_ROLES.BARISTA,
      },
      {
        fullName: 'Head Chef',
        username: 'chef',
        role: USER_ROLES.CHEF,
      },
      {
        fullName: 'Cleaning Staff',
        username: 'cleaner',
        role: USER_ROLES.CLEANER,
      },
    ];

    const password = 'Password123!'; // demo only
    const passwordHash = await User.hashPassword(password);

    const userResults = [];

    // eslint-disable-next-line no-restricted-syntax
    for (const u of usersToSeed) {
      // eslint-disable-next-line no-await-in-loop
      let user = await User.findOne({
        restaurant: restaurant.id,
        username: u.username,
      });

      if (!user) {
        // eslint-disable-next-line no-await-in-loop
        user = await User.create({
          restaurant: restaurant.id,
          fullName: u.fullName,
          username: u.username,
          passwordHash,
          role: u.role,
          isActive: true,
        });
        userResults.push({ username: user.username, created: true });
      } else {
        userResults.push({ username: user.username, created: false });
      }
    }

    // Seed a simple set of daily tasks for key roles if there are none yet.
    const existingTaskCount = await Task.countDocuments({
      restaurant: restaurant.id,
    });

    const today = new Date();

    let taskResults = [];

    if (existingTaskCount === 0) {
      const roleUser = async (username) =>
        User.findOne({ restaurant: restaurant.id, username });

      const waiterUser = await roleUser('waiter');
      const cleanerUser = await roleUser('cleaner');
      const chefUser = await roleUser('chef');

      const tasksToInsert = [];

      if (waiterUser) {
        tasksToInsert.push(
          {
            restaurant: restaurant.id,
            assignedTo: waiterUser.id,
            title: 'Check table readiness before opening',
            description: 'Verify menus, cutlery, and table numbers are in place.',
            category: TASK_CATEGORIES.OPENING,
            scheduledFor: today,
          },
          {
            restaurant: restaurant.id,
            assignedTo: waiterUser.id,
            title: 'Clear and reset tables after rush',
            description: 'Reset dining area after lunch rush.',
            category: TASK_CATEGORIES.MIDDAY,
            scheduledFor: today,
          },
        );
      }

      if (cleanerUser) {
        tasksToInsert.push(
          {
            restaurant: restaurant.id,
            assignedTo: cleanerUser.id,
            title: 'Sanitize restrooms',
            description: 'Check supplies and sanitize all restroom surfaces.',
            category: TASK_CATEGORIES.OPENING,
            scheduledFor: today,
          },
          {
            restaurant: restaurant.id,
            assignedTo: cleanerUser.id,
            title: 'Floor cleaning & trash removal',
            description: 'Clean dining and kitchen floors and remove trash.',
            category: TASK_CATEGORIES.CLOSING,
            scheduledFor: today,
          },
        );
      }

      if (chefUser) {
        tasksToInsert.push({
          restaurant: restaurant.id,
          assignedTo: chefUser.id,
          title: 'Prep mise en place for lunch service',
          description: 'Prepare core ingredients and sauces before service.',
          category: TASK_CATEGORIES.OPENING,
          scheduledFor: today,
        });
      }

      if (tasksToInsert.length > 0) {
        const inserted = await Task.insertMany(tasksToInsert);
        taskResults = inserted.map((t) => ({
          id: t.id,
          title: t.title,
          assignee: String(t.assignedTo),
        }));
      }
    }

    // eslint-disable-next-line no-console
    console.log('Seed complete for restaurant:', {
      id: restaurant.id,
      name: restaurant.name,
      code: restaurant.code,
    });
    // eslint-disable-next-line no-console
    console.table(userResults);
    // eslint-disable-next-line no-console
    console.log(
      'Demo login details — restaurantCode: BOLE-ATLAS, password: Password123!',
    );

    if (taskResults.length > 0) {
      console.log('Seeded tasks:');
      console.table(taskResults);
    }

    const dishCount = await Dish.countDocuments({ restaurant: restaurant.id });
    if (dishCount === 0) {
      const seededDishes = await Dish.insertMany([
        {
          restaurant: restaurant.id,
          name: 'Doro Wot',
          price: 250,
          channel: 'KITCHEN',
        },
        {
          restaurant: restaurant.id,
          name: 'Kitfo',
          price: 280,
          channel: 'KITCHEN',
        },
        {
          restaurant: restaurant.id,
          name: 'Macchiato',
          price: 60,
          channel: 'BAR',
        },
        {
          restaurant: restaurant.id,
          name: 'Fresh Juice',
          price: 80,
          channel: 'BAR',
        },
      ]);
      console.log('Seeded dishes:');
      console.table(
        seededDishes.map((d) => ({
          id: d.id,
          name: d.name,
          price: d.price,
          channel: d.channel,
        })),
      );
    }

    process.exit(0);
  } catch (err) {
    // eslint-disable-next-line no-console
    console.error('Seed script failed', err);
    process.exit(1);
  }
}

run();


