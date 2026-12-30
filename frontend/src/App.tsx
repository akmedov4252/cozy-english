import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { Navigate, Route, Routes } from "react-router-dom";

import { currentUser, type User } from "./api";
import Layout from "./components/Layout";
import Admin from "./pages/Admin";
import AdminGroups from "./pages/AdminGroups";
import AdminLessons from "./pages/AdminLessons";
import Assistant from "./pages/Assistant";
import Home from "./pages/Home";
import Leaderboard from "./pages/Leaderboard";
import LessonDetail from "./pages/LessonDetail";
import LevelTest from "./pages/LevelTest";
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
        <Route path="/app/lessons/:id" element={user ? <LessonDetail /> : toLogin} />
        <Route path="/app/leaderboard" element={user ? <Leaderboard user={user} /> : toLogin} />
        <Route path="/app/assistant" element={user ? <Assistant /> : toLogin} />
        <Route path="/app/level-test" element={user ? <LevelTest /> : toLogin} />
        <Route path="/admin" element={user ? (user.role === "admin" ? <Admin /> : toApp) : toLogin} />
        <Route path="/admin/groups" element={user ? (user.role === "admin" ? <AdminGroups /> : toApp) : toLogin} />
        <Route path="/admin/lessons" element={user ? (user.role === "admin" ? <AdminLessons /> : toApp) : toLogin} />
      </Routes>
    </Layout>
  );
}
