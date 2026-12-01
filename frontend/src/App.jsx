import { Routes, Route } from "react-router-dom";
import ProtectedRoute from "./routes/ProtectedRoute.jsx";
import Landing from "./pages/Landing.jsx";
import SignIn from "./pages/SignIn.jsx";
import SignUp from "./pages/SignUp.jsx";
import Arena from "./pages/Arena.jsx";
import Character from "./pages/Character.jsx";
import Room from "./pages/Room.jsx";
import ErrorPage from "./pages/ErrorPage.jsx";

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Landing />} />
      <Route path="/signin" element={<SignIn />} />
      <Route path="/signup" element={<SignUp />} />
      <Route element={<ProtectedRoute />}>
        <Route path="/arena" element={<Arena />} />
        <Route path="/character" element={<Character />} />
        <Route path="/room/:roomId" element={<Room />} />
      </Route>
      <Route path="*" element={<ErrorPage status={404} />} />
    </Routes>
  );
}
