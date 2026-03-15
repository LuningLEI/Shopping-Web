import { ShoppingCartIcon, ChevronDownIcon } from "@heroicons/react/24/outline";
import { Link, useNavigate } from "react-router-dom";
import { useContext, useState } from "react";
import { Context } from "./Context";
import Menu from "@mui/material/Menu";
import MenuItem from "@mui/material/MenuItem";
import Snackbar from "@mui/material/Snackbar";
import Alert from "@mui/material/Alert";
import Dialog from "@mui/material/Dialog";
import DialogTitle from "@mui/material/DialogTitle";
import DialogContent from "@mui/material/DialogContent";
import DialogContentText from "@mui/material/DialogContentText";
import DialogActions from "@mui/material/DialogActions";
import Button from "@mui/material/Button";
import { Search } from "./";
import SideBar from "./SideBar";

const NavBar = () => {
  const { user, setUser, cartSum, setCartSum } = useContext(Context);
  const navigate = useNavigate();

  // State for the dropdown menu
  const [anchorEl, setAnchorEl] = useState(null);
  // Snackbar state for notifications
  const [snackbar, setSnackbar] = useState({
    open: false,
    message: "",
    severity: "success",
  });
  // State for logout confirmation dialog
  const [openLogoutDialog, setOpenLogoutDialog] = useState(false);

  const handleProfileMenuOpen = (event) => {
    setAnchorEl(event.currentTarget);
  };

  const handleMenuClose = () => {
    setAnchorEl(null);
  };

  const handleSnackbarClose = (event, reason) => {
    if (reason === "clickaway") return;
    setSnackbar((prev) => ({ ...prev, open: false }));
  };

  // Called when the user confirms logout in the dialog
  const handleLogoutConfirmed = () => {
    setOpenLogoutDialog(false);
    // Perform logout actions
    localStorage.removeItem("user");
    localStorage.removeItem("cartSum");
    setUser(null);
    setCartSum(0);
    setSnackbar({
      open: true,
      message: "Successfully logged out!",
      severity: "success",
    });
    // Delay navigation to allow Snackbar display
    setTimeout(() => {
      navigate("/");
    }, 1000);
  };

  return (
    <>
      <header className="w-full">
        <div className="flex flex-col sm:flex-row bg-ac-blue text-white min-h-[60px] px-4 sm:px-2 py-2 sm:py-0">
          {/* Left: Logo */}
          <div className="flex items-center justify-start">
            <Link to={"/"}>
              <div className="inline-block px-2 py-1 font-bold text-white text-lg sm:text-base hover:border hover:border-white hover:rounded-md transition-all duration-200">
                LAKEVIEW BIO
              </div>
            </Link>
          </div>

          {/* Middle: Search */}
          <div className="hidden sm:flex grow items-center justify-center ml-2 mr-2 sm:mr-0">
            <Search />
          </div>

          {/* Right: User Menu and Cart */}
          <div className="flex items-center justify-end ml-2">
            {user ? (
              <div>
                <button
                  onClick={handleProfileMenuOpen}
                  className="flex items-center text-xs sm:text-sm xl:text-base"
                >
                  Hello, {user.name}
                  <ChevronDownIcon className="ml-1 h-4 w-4" />
                </button>
                <Menu
                  anchorEl={anchorEl}
                  open={Boolean(anchorEl)}
                  onClose={handleMenuClose}
                  anchorOrigin={{
                    vertical: "bottom",
                    horizontal: "right",
                  }}
                  transformOrigin={{
                    vertical: "top",
                    horizontal: "right",
                  }}
                >
                  {/* <MenuItem onClick={() => { handleMenuClose(); navigate("/account"); }}>Account</MenuItem> 
                  <MenuItem onClick={() => { handleMenuClose(); navigate("/recommendations"); }}>Recommendations</MenuItem>
                  <MenuItem onClick={() => { handleMenuClose(); navigate("/orders"); }}>Orders</MenuItem>*/}
                  <MenuItem onClick={() => { handleMenuClose(); navigate("/history"); }}>Browsing History</MenuItem> 
                  <MenuItem onClick={() => { handleMenuClose(); setOpenLogoutDialog(true); }}>Logout</MenuItem>
                </Menu>
              </div>
            ) : (
              <Link to="/login">
                <div className="text-xs sm:text-sm underline mr-4">Sign in</div>
              </Link>
            )}

            {/* Cart */}
            <Link
              to={"/checkout"}
              onClick={(e) => {
                if (!user) {
                  e.preventDefault();
                  setSnackbar({
                    open: true,
                    message: "Please log in first!",
                    severity: "error",
                  });
                }
              }}
            >
              <div className="flex items-center justify-center h-8 sm:h-10 w-8 sm:w-10 relative">
                <div className="flex items-center justify-center h-full w-full relative">
                  {/* Icon */}
                  <ShoppingCartIcon className="h-full w-full relative mt-1" />
                  {/* Cart Number Badge */}
                  {cartSum > 0 && (
                    <span className="absolute top-1 right-0 -mt-1 -mr-1 bg-red-500 text-white text-[10px] sm:text-xs font-bold rounded-full h-4 w-4 flex items-center justify-center">
                      {cartSum}
                    </span>
                  )}
                </div>
              </div>

            </Link>
          </div>

          {/* Middle: Search */}
          <div className="sm:hidden flex grow items-center justify-center ml-2 mr-2 sm:mr-0">
            <Search />
          </div>

        </div>

        {/* Navigation Bar */}
        <div className="flex items-center bg-ac-light_blue text-white space-x-4 text-xs sm:text-sm px-4 sm:px-6 py-2">
          <SideBar />
          {/* Add more nav items here */}
        </div>
      </header>


      {/* Logout confirmation dialog */}
      <Dialog
        open={openLogoutDialog}
        onClose={() => setOpenLogoutDialog(false)}
      >
        <DialogTitle>Confirm Logout</DialogTitle>
        <DialogContent>
          <DialogContentText>
            Are you sure you want to logout?
          </DialogContentText>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setOpenLogoutDialog(false)} color="primary">
            Cancel
          </Button>
          <Button onClick={handleLogoutConfirmed} color="primary" autoFocus>
            Logout
          </Button>
        </DialogActions>
      </Dialog>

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
    </>
  );
};

export default NavBar;
