import { Outlet, Route, Routes } from 'react-router-dom';
import './App.css';
import AppLayout from './layouts/AppLayout.jsx';
import RestaurantPortalLanding from './pages/portal/RestaurantPortalLanding.jsx';
import LoginPage from './pages/auth/LoginPage.jsx';
import TeamHome from './pages/team/TeamHome.jsx';
import DailyOperationsPage from './pages/team/DailyOperationsPage.jsx';
import ManagementHome from './pages/management/ManagementHome.jsx';
import StaffAttendanceInsightsPage from './pages/management/StaffAttendanceInsightsPage.jsx';
import QrGeneratorPage from './pages/management/QrGeneratorPage.jsx';
import ExecutiveHome from './pages/executive/ExecutiveHome.jsx';
import WaiterOrdersPage from './pages/team/WaiterOrdersPage.jsx';
import KitchenTrackerPage from './pages/kitchen/KitchenTrackerPage.jsx';
import BaristaQueuePage from './pages/barista/BaristaQueuePage.jsx';
import InventoryLayout from './layouts/InventoryLayout.jsx';
import InventoryDashboard from './pages/inventory/InventoryDashboard.jsx';
import InventorySales from './pages/inventory/InventorySales.jsx';
import InventoryMenuItems from './pages/inventory/InventoryMenuItems.jsx';
import InventoryMaterials from './pages/inventory/InventoryMaterials.jsx';
import InventoryUnits from './pages/inventory/InventoryUnits.jsx';
import QrTaskCompletePage from './pages/qr/QrTaskCompletePage.jsx';
import QrScanPage from './pages/team/QrScanPage.jsx';
import TeamTrainingListPage from './pages/team/TeamTrainingListPage.jsx';
import TeamTrainingCoursePage from './pages/team/TeamTrainingCoursePage.jsx';
import TrainingSupervisorHubPage from './pages/management/TrainingSupervisorHubPage.jsx';
import TrainingCourseEditorPage from './pages/management/TrainingCourseEditorPage.jsx';
import NotFound from './pages/system/NotFound.jsx';
import ProtectedRoute from './components/auth/ProtectedRoute.jsx';
import { USER_ROLES } from './constants/roles.js';

const MANAGEMENT_HOME_ROLES = [
  USER_ROLES.RESTAURANT_OWNER,
  USER_ROLES.EXECUTIVE,
  USER_ROLES.RESTAURANT_MANAGER,
  USER_ROLES.SUPERVISOR,
  USER_ROLES.KITCHEN_MANAGER,
  USER_ROLES.INVENTORY_MANAGER,
];

function App() {
  return (
    <Routes>
      <Route
        path="/"
        element={
          <AppLayout>
            <RestaurantPortalLanding />
          </AppLayout>
        }
      />
      <Route
        path="/login"
        element={
          <AppLayout>
            <LoginPage />
          </AppLayout>
        }
      />
      <Route
        path="/team"
        element={
          <AppLayout>
            <ProtectedRoute
              allowedRoles={[
                USER_ROLES.WAITER,
                USER_ROLES.BARISTA,
                USER_ROLES.CHEF,
                USER_ROLES.CLEANER,
                USER_ROLES.KITCHEN_MANAGER,
                USER_ROLES.INVENTORY_MANAGER,
              ]}
            >
              <TeamHome />
            </ProtectedRoute>
          </AppLayout>
        }
      />
      <Route
        path="/team/daily-operations"
        element={
          <AppLayout>
            <ProtectedRoute
              allowedRoles={[
                USER_ROLES.WAITER,
                USER_ROLES.BARISTA,
                USER_ROLES.CHEF,
                USER_ROLES.CLEANER,
                USER_ROLES.KITCHEN_MANAGER,
                USER_ROLES.INVENTORY_MANAGER,
              ]}
            >
              <DailyOperationsPage />
            </ProtectedRoute>
          </AppLayout>
        }
      />
      <Route
        path="/team/scan-qr"
        element={
          <AppLayout>
            <ProtectedRoute
              allowedRoles={[
                USER_ROLES.WAITER,
                USER_ROLES.BARISTA,
                USER_ROLES.CHEF,
                USER_ROLES.CLEANER,
                USER_ROLES.KITCHEN_MANAGER,
                USER_ROLES.INVENTORY_MANAGER,
              ]}
            >
              <QrScanPage />
            </ProtectedRoute>
          </AppLayout>
        }
      />
      <Route
        path="/team/training"
        element={
          <AppLayout>
            <ProtectedRoute
              allowedRoles={[
                USER_ROLES.WAITER,
                USER_ROLES.BARISTA,
                USER_ROLES.CHEF,
                USER_ROLES.CLEANER,
                USER_ROLES.KITCHEN_MANAGER,
                USER_ROLES.INVENTORY_MANAGER,
              ]}
            >
              <TeamTrainingListPage />
            </ProtectedRoute>
          </AppLayout>
        }
      />
      <Route
        path="/team/training/:courseId"
        element={
          <AppLayout>
            <ProtectedRoute
              allowedRoles={[
                USER_ROLES.WAITER,
                USER_ROLES.BARISTA,
                USER_ROLES.CHEF,
                USER_ROLES.CLEANER,
                USER_ROLES.KITCHEN_MANAGER,
                USER_ROLES.INVENTORY_MANAGER,
              ]}
            >
              <TeamTrainingCoursePage />
            </ProtectedRoute>
          </AppLayout>
        }
      />
      <Route
        path="/management"
        element={
          <AppLayout>
            <Outlet />
          </AppLayout>
        }
      >
        <Route
          index
          element={
            <ProtectedRoute allowedRoles={MANAGEMENT_HOME_ROLES}>
              <ManagementHome />
            </ProtectedRoute>
          }
        />
        <Route
          path="attendance"
          element={
            <ProtectedRoute allowedRoles={MANAGEMENT_HOME_ROLES}>
              <StaffAttendanceInsightsPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="qr"
          element={
            <ProtectedRoute
              allowedRoles={[
                USER_ROLES.RESTAURANT_OWNER,
                USER_ROLES.EXECUTIVE,
                USER_ROLES.RESTAURANT_MANAGER,
                USER_ROLES.SUPERVISOR,
              ]}
            >
              <QrGeneratorPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="training"
          element={
            <ProtectedRoute allowedRoles={[USER_ROLES.SUPERVISOR]}>
              <TrainingSupervisorHubPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="training/:courseId"
          element={
            <ProtectedRoute allowedRoles={[USER_ROLES.SUPERVISOR]}>
              <TrainingCourseEditorPage />
            </ProtectedRoute>
          }
        />
      </Route>
      <Route
        path="/inventory"
        element={
          <AppLayout>
            <ProtectedRoute
              allowedRoles={[
                USER_ROLES.INVENTORY_MANAGER,
                USER_ROLES.RESTAURANT_MANAGER,
                USER_ROLES.RESTAURANT_OWNER,
                USER_ROLES.SUPERVISOR,
                USER_ROLES.EXECUTIVE,
                USER_ROLES.KITCHEN_MANAGER,
              ]}
            >
              <InventoryLayout />
            </ProtectedRoute>
          </AppLayout>
        }
      >
        <Route index element={<InventoryDashboard />} />
        <Route path="sales" element={<InventorySales />} />
        <Route path="menu" element={<InventoryMenuItems />} />
        <Route path="materials" element={<InventoryMaterials />} />
        <Route path="units" element={<InventoryUnits />} />
      </Route>
      <Route
        path="/executive"
        element={
          <AppLayout>
            <ProtectedRoute
              allowedRoles={[
                USER_ROLES.EXECUTIVE,
                USER_ROLES.RESTAURANT_OWNER,
              ]}
            >
              <ExecutiveHome />
            </ProtectedRoute>
          </AppLayout>
        }
      />
      <Route
        path="/waiter/orders"
        element={
          <AppLayout>
            <ProtectedRoute allowedRoles={[USER_ROLES.WAITER]}>
              <WaiterOrdersPage />
            </ProtectedRoute>
          </AppLayout>
        }
      />
      <Route
        path="/kitchen/tracker"
        element={
          <AppLayout>
            <ProtectedRoute
              allowedRoles={[USER_ROLES.CHEF, USER_ROLES.KITCHEN_MANAGER]}
            >
              <KitchenTrackerPage />
            </ProtectedRoute>
          </AppLayout>
        }
      />
      <Route
        path="/barista/queue"
        element={
          <AppLayout>
            <ProtectedRoute allowedRoles={[USER_ROLES.BARISTA]}>
              <BaristaQueuePage />
            </ProtectedRoute>
          </AppLayout>
        }
      />
      <Route
        path="/qr/task/:taskId"
        element={
          <AppLayout>
            {/* Any authenticated staff can complete a QR-linked task */}
            <ProtectedRoute
              allowedRoles={[
                USER_ROLES.WAITER,
                USER_ROLES.BARISTA,
                USER_ROLES.CHEF,
                USER_ROLES.CLEANER,
                USER_ROLES.KITCHEN_MANAGER,
                USER_ROLES.INVENTORY_MANAGER,
                USER_ROLES.RESTAURANT_MANAGER,
                USER_ROLES.SUPERVISOR,
                USER_ROLES.RESTAURANT_OWNER,
                USER_ROLES.EXECUTIVE,
              ]}
            >
              <QrTaskCompletePage />
            </ProtectedRoute>
          </AppLayout>
        }
      />
      <Route
        path="*"
        element={
          <AppLayout>
            <NotFound />
          </AppLayout>
        }
      />
    </Routes>
  );
}

export default App;

