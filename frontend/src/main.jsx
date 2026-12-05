import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./index.css";
import Login from "./pages/Login.jsx";
import {
  createBrowserRouter,
  createRoutesFromElements,
  Route,
  RouterProvider,
} from "react-router-dom";
import AuthProvider from "./context/AuthContext.jsx";
import Logout from "./components/Logout.jsx";
import Error from "./pages/Error.jsx";
import Admin from "./pages/admin/Admin.jsx";
import AdminDashboard from "./pages/admin/AdminDashboard.jsx";
import { ToastContainer } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import Plans from "./pages/admin/Plans.jsx";
import Members from "./pages/admin/Members.jsx";
import Memberships from "./pages/admin/Memberships.jsx";
import BackendStartupGate from "./components/BackendStartupGate.jsx";

const router = createBrowserRouter(
  createRoutesFromElements(
    <>
      {/* Auth Routes */}
      <Route path="/" element={<Login />}></Route>
      <Route path="/logout" element={<Logout />}></Route>
      {/* Admin Routes */}
      <Route path="/admin" element={<Admin />}>
        <Route index element={<AdminDashboard />}></Route>
        <Route path="plans" element={<Plans />}></Route>
        <Route path="members" element={<Members />}></Route>
        <Route path="memberships" element={<Memberships />}></Route>
      </Route>
      {/* Error Route */}
      <Route path="*" element={<Error />}></Route>
    </>,
  ),
);

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <BackendStartupGate>
      <AuthProvider>
        <RouterProvider router={router} />
        <ToastContainer
          position="top-right"
          autoClose={3000}
          hideProgressBar={false}
          newestOnTop
          closeOnClick
          pauseOnHover
          draggable
          theme="light"
        />
      </AuthProvider>
    </BackendStartupGate>
  </StrictMode>,
);
