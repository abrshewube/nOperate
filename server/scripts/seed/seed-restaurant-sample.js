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
        role: USER_ROLES.EXECUTIVE,
      },
      {
        fullName: 'Restaurant Owner',
        role: USER_ROLES.RESTAURANT_OWNER,
      },
      {
        fullName: 'Restaurant Manager',
        role: USER_ROLES.RESTAURANT_MANAGER,
      },
      {
        fullName: 'Floor Supervisor',
        role: USER_ROLES.SUPERVISOR,
      },
      {
        fullName: 'Kitchen Manager',
        role: USER_ROLES.KITCHEN_MANAGER,
      },
      {
        fullName: 'Inventory Manager',
        role: USER_ROLES.INVENTORY_MANAGER,
      },
      {
        fullName: 'Senior Waiter',
        role: USER_ROLES.WAITER,
      },
      {
        fullName: 'Head Barista',
        role: USER_ROLES.BARISTA,
      },
      {
        fullName: 'Head Chef',
        role: USER_ROLES.CHEF,
      },
      {
        fullName: 'Cleaning Staff',
        role: USER_ROLES.CLEANER,
      },
    ];

    const pin = '1234'; // demo only
    const pinHash = await User.hashPin(pin);

    const userResults = [];

    // eslint-disable-next-line no-restricted-syntax
    for (const u of usersToSeed) {
      // eslint-disable-next-line no-await-in-loop
      let user = await User.findOne({
        restaurant: restaurant.id,
        role: u.role,
      });

      if (!user) {
        // eslint-disable-next-line no-await-in-loop
        user = await User.create({
          restaurant: restaurant.id,
          fullName: u.fullName,
          pinHash,
          role: u.role,
          isActive: true,
        });
        userResults.push({
          fullName: user.fullName,
          role: user.role,
          created: true,
          pinUpdated: true,
        });
      } else {
        // Backfill PIN for legacy users that don't yet have a pinHash
        if (!user.pinHash) {
          // eslint-disable-next-line no-await-in-loop
          user.pinHash = pinHash;
          // eslint-disable-next-line no-await-in-loop
          await user.save();
          userResults.push({
            fullName: user.fullName,
            role: user.role,
            created: false,
            pinUpdated: true,
          });
        } else {
          userResults.push({
            fullName: user.fullName,
            role: user.role,
            created: false,
            pinUpdated: false,
          });
        }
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
      'Demo login details — restaurantCode: BOLE-ATLAS, select role (e.g. WAITER) and use PIN: 1234',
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
        role: USER_ROLES.CLEANER,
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
          // Opening (5) - mark a couple as QR-verified items
          {
            title: 'Sweep and mop all guest areas',
            description:
              'Ensure floors in dining, bar, and hallway areas are clean and dry before opening.',
            category: TASK_CATEGORIES.OPENING,
            requiresQrScan: true,
          },
          {
            title: 'Sanitize all door handles and touchpoints',
            description:
              'Wipe and sanitize handles, rails, POS counters, and other high-touch surfaces.',
            category: TASK_CATEGORIES.OPENING,
            requiresQrScan: true,
          },
          {
            title: 'Check and restock restroom supplies',
            description:
              'Refill tissue, soap, paper towels, and air fresheners in all restrooms.',
            category: TASK_CATEGORIES.OPENING,
            requiresQrScan: false,
          },
          {
            title: 'Inspect outdoor entrance and signage',
            description:
              'Remove any trash, wipe signage, and make sure entrance is welcoming.',
            category: TASK_CATEGORIES.OPENING,
            requiresQrScan: false,
          },
          {
            title: 'Set up cleaning cart and materials',
            description:
              'Prepare mops, buckets, chemicals, and cloths so you are ready for service.',
            category: TASK_CATEGORIES.OPENING,
            requiresQrScan: false,
          },
          // Closing (5)
          {
            title: 'Deep clean restrooms after closing',
            description:
              'Scrub toilets, sinks, mirrors, and floors; empty bins and restock supplies.',
            category: TASK_CATEGORIES.CLOSING,
            requiresQrScan: true,
          },
          {
            title: 'Final floor cleaning (dining & bar areas)',
            description:
              'Sweep and mop all guest areas, removing stains and spills before closing.',
            category: TASK_CATEGORIES.CLOSING,
            requiresQrScan: false,
          },
          {
            title: 'Collect and dispose of all trash bags',
            description:
              'Replace liners in dining, bar, kitchen pass, and restroom bins.',
            category: TASK_CATEGORIES.CLOSING,
            requiresQrScan: false,
          },
          {
            title: 'Wipe and sanitize tables and chairs',
            description:
              'Ensure all tables, chair backs, and armrests are clean and ready for next shift.',
            category: TASK_CATEGORIES.CLOSING,
            requiresQrScan: false,
          },
          {
            title: 'Final inspection with supervisor',
            description:
              'Walk through all areas with supervisor/manager for final sign-off.',
            category: TASK_CATEGORIES.CLOSING,
            requiresQrScan: true,
          },
        ];

        await TaskTemplate.insertMany(
          cleanerTemplates.map((tpl) => ({
            restaurant: restaurant.id,
            assignedToRole: USER_ROLES.CLEANER,
            title: tpl.title,
            description: tpl.description,
            category: tpl.category,
            requiresQrScan: Boolean(tpl.requiresQrScan),
            isActive: true,
            createdBy: createdBy.id,
          })),
        );

        console.log(
          `Seeded ${cleanerTemplates.length} CLEANER task templates for daily checklists.`,
        );
      }
    }

    // Seed barista QR-enabled templates (one per segment) if none exist
    const existingBaristaTemplates = await TaskTemplate.countDocuments({
      restaurant: restaurant.id,
      assignedToRole: USER_ROLES.BARISTA,
    });

    if (existingBaristaTemplates === 0) {
      const baristaUser = await User.findOne({
        restaurant: restaurant.id,
        role: USER_ROLES.BARISTA,
      });

      const createdByBarista =
        baristaUser ||
        (await User.findOne({
          restaurant: restaurant.id,
          role: USER_ROLES.RESTAURANT_MANAGER,
        })) ||
        (await User.findOne({
          restaurant: restaurant.id,
          role: USER_ROLES.RESTAURANT_OWNER,
        }));

      if (createdByBarista) {
        const baristaTemplates = [
          {
            title: 'Prepare espresso machine and grinders',
            description:
              'Backflush, wipe, and test espresso machine; check grinders and beans at opening.',
            category: TASK_CATEGORIES.OPENING,
            requiresQrScan: true,
          },
          {
            title: 'Midday bar station check',
            description:
              'Confirm milk, syrups, cups, and ice are stocked and bar is clean.',
            category: TASK_CATEGORIES.MIDDAY,
            requiresQrScan: true,
          },
          {
            title: 'End-of-day machine cleaning',
            description:
              'Deep clean espresso machine, grinders, and milk jugs before closing.',
            category: TASK_CATEGORIES.CLOSING,
            requiresQrScan: true,
          },
          {
            title: 'Handover notes for next shift',
            description:
              'Record bean levels, machine issues, and special requests for the next barista.',
            category: TASK_CATEGORIES.HANDOVER,
            requiresQrScan: true,
          },
        ];

        await TaskTemplate.insertMany(
          baristaTemplates.map((tpl) => ({
            restaurant: restaurant.id,
            assignedToRole: USER_ROLES.BARISTA,
            title: tpl.title,
            description: tpl.description,
            category: tpl.category,
            requiresQrScan: Boolean(tpl.requiresQrScan),
            isActive: true,
            createdBy: createdByBarista.id,
          })),
        );

        console.log(
          `Seeded ${baristaTemplates.length} BARISTA task templates with QR verification.`,
        );
      }
    }

    // Seed waiter QR-enabled templates (one per segment) if none exist
    const existingWaiterTemplates = await TaskTemplate.countDocuments({
      restaurant: restaurant.id,
      assignedToRole: USER_ROLES.WAITER,
    });

    if (existingWaiterTemplates === 0) {
      const waiterUser = await User.findOne({
        restaurant: restaurant.id,
        role: USER_ROLES.WAITER,
      });

      const createdByWaiter =
        waiterUser ||
        (await User.findOne({
          restaurant: restaurant.id,
          role: USER_ROLES.SUPERVISOR,
        })) ||
        (await User.findOne({
          restaurant: restaurant.id,
          role: USER_ROLES.RESTAURANT_MANAGER,
        }));

      if (createdByWaiter) {
        const waiterTemplates = [
          {
            title: 'Opening table readiness check',
            description:
              'Verify all assigned tables are set with menus, cutlery, and condiments.',
            category: TASK_CATEGORIES.OPENING,
            requiresQrScan: true,
          },
          {
            title: 'Midday service station check',
            description:
              'Confirm POS, napkins, cutlery, and trays are stocked at service station.',
            category: TASK_CATEGORIES.MIDDAY,
            requiresQrScan: true,
          },
          {
            title: 'Closing section reset',
            description:
              'Ensure tables are cleared, cleaned, and reset for the next shift.',
            category: TASK_CATEGORIES.CLOSING,
            requiresQrScan: true,
          },
          {
            title: 'Handover notes for next waiter',
            description:
              'Leave notes about open tabs, VIP guests, or special instructions.',
            category: TASK_CATEGORIES.HANDOVER,
            requiresQrScan: true,
          },
        ];

        await TaskTemplate.insertMany(
          waiterTemplates.map((tpl) => ({
            restaurant: restaurant.id,
            assignedToRole: USER_ROLES.WAITER,
            title: tpl.title,
            description: tpl.description,
            category: tpl.category,
            requiresQrScan: Boolean(tpl.requiresQrScan),
            isActive: true,
            createdBy: createdByWaiter.id,
          })),
        );

        console.log(
          `Seeded ${waiterTemplates.length} WAITER task templates with QR verification.`,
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


