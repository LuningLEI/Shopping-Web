import React, { useState, useContext } from "react";
import { Link, useNavigate } from "react-router-dom";
import Snackbar from "@mui/material/Snackbar";
import Alert from "@mui/material/Alert";
import { Context } from "./Context";
import { postAPI } from "../utils/CallApi";
const Login = () => {
  const { user, setUser } = useContext(Context);
  const [formData, setFormData] = useState({
    email: "",
    password: "",
  });
  const [snackbar, setSnackbar] = useState({
    open: false,
    message: "",
    severity: "success", // "success" or "error"
  });
  const navigate = useNavigate();

  const handleSnackbarClose = (event, reason) => {
    if (reason === "clickaway") {
      return;
    }
    setSnackbar({ ...snackbar, open: false });
  };

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const response = await postAPI("api/login", {
        email: formData.email,
        password: formData.password,
      });
      const data = response.data;
      console.log("Login successful:", data.user_id);

      // Store user info in localStorage
      localStorage.setItem(
        "user",
        JSON.stringify({
          user_id: data.user_id,
          name: data.name,
        })
      );
      setUser({
        user_id: data.user_id,
        name: data.name,
      });
      setSnackbar({
        open: true,
        message: "Successfully logged in!",
        severity: "success",
      });
      // Delay navigation to allow the snackbar message to display
      setTimeout(() => {
        navigate("/");
        window.location.reload();
      }, 3000);
    } catch (error) {
      console.error("Login error:", error);
      setSnackbar({
        open: true,
        message: error.message || "Login failed",
        severity: "error",
      });
    }
  };

  return (
    <div className="flex flex-col items-center justify-center min-h-[80vh]">
      <div className="p-5 border border-gray-300 rounded-lg w-[400px]">
        <h2 className="text-2xl font-bold mb-3 text-center">Login</h2>
        <form onSubmit={handleSubmit}>
          <div className="mb-2">
            <label className="block text-base font-bold mb-1">Email</label>
            <input
              type="email"
              name="email"
              value={formData.email}
              onChange={handleChange}
              className="text-lg w-full p-2.5 border-2 border-gray-200 rounded-md outline-offset-2 outline-gray-400"
              required
            />
          </div>
          <div className="mb-2">
            <label className="block text-base font-bold mb-1">Password</label>
            <input
              type="password"
              name="password"
              value={formData.password}
              onChange={handleChange}
              className="text-lg w-full p-2.5 border-2 border-gray-200 rounded-md outline-offset-2 outline-gray-400"
              required
            />
          </div>
          <button
            type="submit"
            className="w-full bg-gray-300 hover:bg-gray-400 p-2.5 rounded-md text-black font-bold"
          >
            Login
          </button>
        </form>
        <div className="mt-2.5 text-center">
          <p className="text-black">
            Don't have an account?{" "}
            <Link
              to="/register"
              className="text-orange-500 hover:text-orange-600 underline"
            >
              Register
            </Link>
          </p>
        </div>
        <div className="mt-2.5 text-center">
          <p className="text-black">
            <Link 
              to="/forgot_password"
              className="text-orange-500 hover:text-orange-600 underline">
              Forgot Password?
            </Link>
          </p>
        </div>
      </div>
      {/* Snackbar for notifications */}
      <Snackbar
        open={snackbar.open}
        autoHideDuration={6000}
        onClose={handleSnackbarClose}
      >
        <Alert
          onClose={handleSnackbarClose}
          severity={snackbar.severity}
          sx={{ width: "100%" }}
        >
          {snackbar.message}
        </Alert>
      </Snackbar>
    </div>
  );
};

export default Login;
