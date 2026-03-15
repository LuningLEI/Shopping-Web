import { useEffect, useState } from "react";
import { X } from "lucide-react"; 
//import { Navigation } from "swiper/modules";
import { useNavigate, createSearchParams } from "react-router-dom";
import { getAPI } from "../utils/CallApi";

export default function Sidebar() {
  const [isOpen, setIsOpen] = useState(false);
  const navigate = useNavigate();
  const [categories, setCategories] = useState([]);
  const searchCategory = (category) => {
    navigate({
      pathname: "search",
      search: `${createSearchParams({
        category: `${category}`,
        searchTerm: ``,
      })}`,
    });
  };
  const getCategories = async () => {
    try {
      const response = await getAPI("/categories");
      setCategories(response.data);
    } catch (error) {
      console.error("Error fetching options:", error);
    }
  };
  const handleBestSellersClick = () => {
    navigate("/bestSellers");
  };
  const handleRecommendationClick = () => {
    navigate("/recommendations");
  };
  const handleAccountClick = () => {
    navigate("/account");
  };
  useEffect(() => {
    getCategories();
    if (isOpen) {
      document.body.style.overflow = "hidden"; // Prevent scrolling when sidebar is open
    } else {
      document.body.style.overflow = "auto";
    }
  }, [isOpen]);
  return (
    <div>
      {/* Button Row */}
      <div className="flex items-center space-x-4 mt-2 mb-2">
        {/* "All" Button */}
        <button
          onClick={() => setIsOpen(true)}
          className="flex items-center space-x-2 bg-gray-900 text-white px-4 py-2 rounded-lg hover:bg-gray-800"
        >
          <div className="flex flex-col space-y-1">
            <div className="w-5 h-0.5 bg-white"></div>
            <div className="w-5 h-0.5 bg-white"></div>
            <div className="w-5 h-0.5 bg-white"></div>
          </div>
          <span className="text-base font-semibold">All</span>
        </button>

        {/* "All Products" Button */}
        <button
          className="flex items-center space-x-2 bg-gray-900 text-white px-4 py-2 rounded-lg hover:bg-gray-800"
          onClick={() => searchCategory('All')}
        >
          <span className="text-base sm:text-sm font-semibold">All Products</span>
        </button>
      </div>

      {/* Background Overlay (once only) */}
      {isOpen && (
        <div
          onClick={() => setIsOpen(false)}
          className="fixed inset-0 bg-black opacity-90 z-[9998] mix-blend-multiply pointer-events-auto"
        ></div>
      )}

      {/* Sidebar */}
      <div
        className={`fixed top-0 left-0 h-full w-80 bg-white shadow-lg z-[9999] transform ${
          isOpen ? "translate-x-0" : "-translate-x-full"
        } transition-transform duration-300 ease-in-out`}
      >
        {/* Sidebar Header */}
        <div className="bg-gray-900 text-white p-4 flex justify-between items-center">
          <span className="font-semibold text-lg">Hello, User</span>
          <button onClick={() => setIsOpen(false)} className="p-1">
            <X className="w-6 h-6 text-white" />
          </button>
        </div>

        {/* Sidebar Menu */}
        <nav className="p-4">
          <h2 className="text-lg text-black font-semibold mb-2">Trending</h2>
          <ul className="space-y-2 text-black">
            <li className="hover:text-gray-700 text-left cursor-pointer"  
              onClick={() => {
                handleBestSellersClick();
                setIsOpen(false);
              }}>
              Best Sellers</li>
            <li className="hover:text-gray-700 cursor-pointer" 
              onClick={() => {
                handleRecommendationClick();
                setIsOpen(false);
              }}>
              Recommendations
            </li> 
          </ul>hover:bg-gray-800

          <h2 className="text-lg text-black font-semibold mt-4 mb-2">
            Shop by Category
          </h2>
          <ul className="space-y-2 text-black">
            {categories.map((category, index) => (
              <li
                key={index}
                onClick={() => {
                  searchCategory(category);
                  setIsOpen(false);
                }}
                className="hover:text-gray-700 text-left cursor-pointer"
              >
                {category
                  .replace(/-/g, " ")
                  .replace(/\b\w/g, (char) => char.toUpperCase())}
              </li>
            ))}
          </ul>

          <h2 className="text-lg text-black font-semibold mt-4 mb-2">
            Help & Settings
          </h2>
          <ul className="space-y-2 text-gray-700">
            <li className="hover:text-black cursor-pointer" onClick={() => {
              handleAccountClick();
              setIsOpen(false);
            }}>
              Your Account
            </li>
            {/* <li className="hover:text-black cursor-pointer">Sign In</li> */}
          </ul>
        </nav>
      </div>
    </div>
  );
}
