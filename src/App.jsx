import { BrowserRouter as Router, Routes, Route } from "react-router-dom";
import { Toaster } from "sonner";
import Login from "./pages/LoginTeste";
import Signup from "./pages/Signup";
import Dashboard from "./pages/Dashboard";




function App() {
  return (
    <>
      {/* Rotas do aplicativo */}
      <Router>
        <Routes>
          <Route path="/" element={<Login />} />
          <Route path="/signup" element={<Signup />} />
          <Route path="/dashboard" element={<Dashboard />} />
        </Routes>
      </Router>
      
      {/*Alerta moderno no canto inferior direito */}
      <Toaster richColors position="bottom-right" />
    </>
  );
}

export default App;
