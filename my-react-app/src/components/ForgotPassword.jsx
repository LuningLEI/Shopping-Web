import React, { useState, useContext } from "react";
import { Link, useNavigate } from "react-router-dom";
import Snackbar from "@mui/material/Snackbar";
import Alert from "@mui/material/Alert";
import { Context } from "./Context";
import { postAPI } from "../utils/CallApi";
import SHA256 from "crypto-js/sha256";
const ForgotPassword = () => {
    const [formData, setFormData] = useState({
        name: "",
        email: "",
        securityQuestion: "",
        securityAnswer: "",
        newPassword:"",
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
        setSnackbar((prev) => ({ ...prev, open: false }));
    };
    const handleChange = (e) => {
        const { name, value } = e.target;
        setFormData((prev) => ({ ...prev, [name]: value }));
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        const encryptedAnswer = SHA256(formData.securityAnswer).toString();
        try {
            const response = await postAPI("/forgot_password", {
                name: formData.name,
                email: formData.email,
                securityQuestion: formData.securityQuestion,
                securityAnswer: encryptedAnswer,
                newPassword: formData.newPassword
            });
            const data = response.data;
            console.log("Reset successful:", data);
            setSnackbar({
                open: true,
                message: "Successfully Reset Password!",
                severity: "success",
            });
            setTimeout(() => {
                navigate("/login");
            }, 1000);
        } catch (e) {
            console.error("Reset error:", e);
            setSnackbar({
                open: true,
                message: e.message || "Reset failed",
                severity: "error",
            });
        }
    };

    return (
    <div className="p-6 max-w-md mx-auto border rounded">
        <h2 className="text-xl font-bold mb-4">Forgot Password</h2>
        <form onSubmit={handleSubmit}>
            <input
                name="email"
                type="email"
                placeholder="Your Email"
                value={formData.email}
                onChange={handleChange}
                className="w-full mb-2 p-2 border rounded"
                required
            />

            <select
                name="securityQuestion"
                value={formData.securityQuestion}
                onChange={handleChange}
                className="w-full mb-2 p-2 border rounded"
                required
            >
                <option value="">Select your security question</option>
                <option value="pet">What is your first pet's name?</option>
                <option value="school">What was your elementary school?</option>
                <option value="city">In what city were you born?</option>
            </select>

            <input
                name="securityAnswer"
                type="text"
                placeholder="Answer"
                value={formData.securityAnswer}
                onChange={handleChange}
                className="w-full mb-2 p-2 border rounded"
                required
            />

            <input
                name="newPassword"
                type="password"
                placeholder="New Password"
                value={formData.newPassword}
                onChange={handleChange}
                className="w-full mb-2 p-2 border rounded"
                required
            />

            <button
                type="submit"
                className="w-full p-2 bg-gray-700 text-white rounded hover:bg-gray-800"
            >
                Reset Password
            </button>
        </form>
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

export default ForgotPassword;
