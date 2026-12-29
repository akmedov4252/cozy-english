import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { Navigate, Route, Routes } from "react-router-dom";

import { currentUser, type User } from "./api";
import Layout from "./components/Layout";
import Admin from "./pages/Admin";
import Home from "./pages/Home";
import Login from "./pages/Login";
import Register from "./pages/Register";

export default function App() {
  const { t } = useTranslation();
  // undefined: not asked yet; null: signed out
  const [user, setUser] = useState<User | null | undefined>(undefined);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    currentUser()
      .then(setUser)
      .catch(() => setFailed(true));
  }, []);

  if (user === undefined) {
    return (
      <Layout>
        <p role={failed ? "alert" : "status"}>{t(failed ? "error.unknown" : "loading")}</p>
      </Layout>
    );
  }

  const toApp = <Navigate to="/app" replace />;
  const toLogin = <Navigate to="/login" replace />;

  return (
    <Layout user={user}>
      <Routes>
        <Route index element={user ? toApp : toLogin} />
        <Route path="/register" element={user ? toApp : <Register onSignedIn={setUser} />} />
        <Route path="/login" element={user ? toApp : <Login onSignedIn={setUser} />} />
        <Route path="/app" element={user ? <Home user={user} onSignedOut={() => setUser(null)} /> : toLogin} />
        <Route path="/admin" element={user ? (user.role === "admin" ? <Admin /> : toApp) : toLogin} />
      </Routes>
    </Layout>
  );
}
