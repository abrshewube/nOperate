import '../../src/config/env.js';
import { connectDB } from '../../src/config/db.js';
import { Restaurant } from '../../src/models/restaurant.model.js';
import { User, USER_ROLES } from '../../src/models/user.model.js';
import { Task, TASK_CATEGORIES } from '../../src/models/task.model.js';
import { TaskTemplate } from '../../src/models/taskTemplate.model.js';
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

    // Seed cleaner daily checklist templates (5 opening + 5 closing) if none exist
    const existingCleanerTemplates = await TaskTemplate.countDocuments({
      restaurant: restaurant.id,
      assignedToRole: USER_ROLES.CLEANER,
    });

    if (existingCleanerTemplates === 0) {
      const cleanerUser = await User.findOne({
        restaurant: restaurant.id,
        username: 'cleaner',
      });

      const createdBy =
        cleanerUser ||
        (await User.findOne({
          restaurant: restaurant.id,
          role: USER_ROLES.RESTAURANT_MANAGER,
        })) ||
        (await User.findOne({
          restaurant: restaurant.id,
          role: USER_ROLES.RESTAURANT_OWNER,
        }));

      if (createdBy) {
        const cleanerTemplates = [
          // Opening (5)
          {
            title: 'Sweep and mop all guest areas',
            description:
              'Ensure floors in dining, bar, and hallway areas are clean and dry before opening.',
            category: TASK_CATEGORIES.OPENING,
          },
          {
            title: 'Sanitize all door handles and touchpoints',
            description:
              'Wipe and sanitize handles, rails, POS counters, and other high-touch surfaces.',
            category: TASK_CATEGORIES.OPENING,
          },
          {
            title: 'Check and restock restroom supplies',
            description:
              'Refill tissue, soap, paper towels, and air fresheners in all restrooms.',
            category: TASK_CATEGORIES.OPENING,
          },
          {
            title: 'Inspect outdoor entrance and signage',
            description:
              'Remove any trash, wipe signage, and make sure entrance is welcoming.',
            category: TASK_CATEGORIES.OPENING,
          },
          {
            title: 'Set up cleaning cart and materials',
            description:
              'Prepare mops, buckets, chemicals, and cloths so you are ready for service.',
            category: TASK_CATEGORIES.OPENING,
          },
          // Closing (5)
          {
            title: 'Deep clean restrooms after closing',
            description:
              'Scrub toilets, sinks, mirrors, and floors; empty bins and restock supplies.',
            category: TASK_CATEGORIES.CLOSING,
          },
          {
            title: 'Final floor cleaning (dining & bar areas)',
            description:
              'Sweep and mop all guest areas, removing stains and spills before closing.',
            category: TASK_CATEGORIES.CLOSING,
          },
          {
            title: 'Collect and dispose of all trash bags',
            description:
              'Replace liners in dining, bar, kitchen pass, and restroom bins.',
            category: TASK_CATEGORIES.CLOSING,
          },
          {
            title: 'Wipe and sanitize tables and chairs',
            description:
              'Ensure all tables, chair backs, and armrests are clean and ready for next shift.',
            category: TASK_CATEGORIES.CLOSING,
          },
          {
            title: 'Final inspection with supervisor',
            description:
              'Walk through all areas with supervisor/manager for final sign-off.',
            category: TASK_CATEGORIES.CLOSING,
          },
        ];

        await TaskTemplate.insertMany(
          cleanerTemplates.map((tpl) => ({
            restaurant: restaurant.id,
            assignedToRole: USER_ROLES.CLEANER,
            title: tpl.title,
            description: tpl.description,
            category: tpl.category,
            isActive: true,
            createdBy: createdBy.id,
          })),
        );

        console.log(
          `Seeded ${cleanerTemplates.length} CLEANER task templates for daily checklists.`,
        );
      }
    }

    process.exit(0);
  } catch (err) {
    // eslint-disable-next-line no-console
    console.error('Seed script failed', err);
    process.exit(1);
  }
}

run();


