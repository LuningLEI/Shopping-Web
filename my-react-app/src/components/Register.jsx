import React, { useState, useContext } from "react";
import { Link, useNavigate } from "react-router-dom";
import Snackbar from "@mui/material/Snackbar";
import Alert from "@mui/material/Alert";
import { Context } from "./Context";
import { postAPI } from "../utils/CallApi";
import SHA256 from "crypto-js/sha256";
const Register = () => {
  const { setUser } = useContext(Context);
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    password: "",
    confirmPassword: "",
    securityQuestion: "",
    securityAnswer: "",
  });
  const [snackbar, setSnackbar] = useState({
    open: false,
    message: "",
    severity: "success", // "success" or "error"
  });
  const navigate = useNavigate();

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
  };

  const handleSnackbarClose = (event, reason) => {
    if (reason === "clickaway") {
      return;
    }
    setSnackbar((prev) => ({ ...prev, open: false }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (formData.password !== formData.confirmPassword) {
      setSnackbar({
        open: true,
        message: "Passwords do not match",
        severity: "error",
      });
      return;
    }
    const encryptedAnswer = SHA256(formData.securityAnswer).toString();

    try {
      const response = await postAPI("api/register", {
        name: formData.name,
        email: formData.email,
        password: formData.password,
        securityQuestion: formData.securityQuestion,
        securityAnswer: encryptedAnswer,
      });
      const data = response.data;
      console.log("Registration successful:", data);

      setSnackbar({
        open: true,
        message: "Successfully Registered!",
        severity: "success",
      });

      // Store user info in localStorage
      localStorage.setItem(
        "user",
        JSON.stringify({
          user_id: data.user_id,
          name: formData.name,
          email: formData.email,
        })
      );

      // Automatically login the user by updating context
      setUser({
        user_id: data.user_id,
        name: formData.name,
        email: formData.email,
      });

      // Delay navigation so the snackbar can be visible, then navigate to home
      setTimeout(() => {
        navigate("/");
      }, 1000);
    } catch (error) {
      console.error("Registration error:", error);
      const message =
        error?.response?.data?.error || 
        error?.message ||               
        "Registration failed";          
      setSnackbar({
        open: true,
        message: message,
        severity: "error",
      });
    }
  };

  return (
    <div className="flex flex-col items-center justify-center min-h-[80vh]">
      <div className="p-5 border border-gray-300 rounded-lg w-[400px]">
        <h2 className="text-2xl font-bold mb-3 text-center">Register</h2>
        <form onSubmit={handleSubmit}>
          <div className="mb-2">
            <label className="block text-base font-bold mb-1">Name</label>
            <input
              type="text"
              name="name"
              value={formData.name}
              onChange={handleChange}
              className="text-lg w-full p-2.5 border-2 border-gray-200 rounded-md outline-offset-2 outline-gray-400"
              required
            />
          </div>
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
          <div className="mb-2">
            <label className="block text-base font-bold mb-1">Confirm Password</label>
            <input
              type="password"
              name="confirmPassword"
              value={formData.confirmPassword}
              onChange={handleChange}
              className="text-lg w-full p-2.5 border-2 border-gray-200 rounded-md outline-offset-2 outline-gray-400"
              required
            />
          </div>
          <div className="mb-2">
            <label className="block text-base font-bold mb-1">Security Question</label>
            <select
              name="securityQuestion"
              value={formData.securityQuestion}
              onChange={handleChange}
              className="text-lg w-full p-2.5 border-2 border-gray-200 rounded-md"
              required
            >
              <option value="">Select a question</option>
              <option value="pet">What is your first pet's name?</option>
              <option value="school">What was the name of your elementary school?</option>
              <option value="city">In what city were you born?</option>
            </select>
          </div>

          <div className="mb-4">
            <label className="block text-base font-bold mb-1">Security Answer</label>
            <input
              type="text"
              name="securityAnswer"
              value={formData.securityAnswer}
              onChange={handleChange}
              className="text-lg w-full p-2.5 border-2 border-gray-200 rounded-md"
              required
            />
          </div>
          
          <button
            type="submit"
            className="w-full bg-gray-300 hover:bg-gray-400 p-2.5 rounded-md text-black font-bold"
          >
            Register
          </button>
        </form>
        <div className="mt-2.5 text-center">
          <p className="text-black">
            Already have an account?{" "}
            <Link
              to="/login"
              className="text-orange-500 hover:text-orange-600 underline"
            >
              Sign in
            </Link>
          </p>
        </div>
      </div>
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

export default Register;
