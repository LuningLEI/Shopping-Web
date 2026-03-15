import { useNavigate, createSearchParams } from "react-router-dom";
import { useState, useEffect } from "react";

import { getAPI } from "../utils/CallApi";

const CarouselCategory = () => {
  const navigate = useNavigate();
  const [categories, setCategories] = useState([]);
  useEffect(() => {
    const getCategories = async () => {
      try {
        const response = await getAPI("/categories");
        console.log("Fetched categories:", response.data); // Debug log
        setCategories(response.data); 
      } catch (error) {
        console.error("Error fetching categories:", error);
      }
    };

    getCategories();
  }, []);
  const searchCategory = (category) => {
    navigate({
      pathname: "search",
      search: `${createSearchParams({
        category: `${category}`,
        searchTerm: ``,
      })}`,
    });
  };

  return (
    <div className="bg-white m-3">
      <div className="text-2xl font-semibold p-3">Shop by Category</div>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {categories.map((category, index) => (
          <div
            key={index}
            onClick={() => searchCategory(category)}
            className="bg-white shadow rounded p-4 text-center cursor-pointer"
          >
            <img
              src={`../images/${index+1}.png`}
              alt={category}
              className="w-full h-48 object-cover rounded"
            />
            <span className="mt-4 text-base font-medium block">{category.replace(/-/g, " ").replace(/\b\w/g, (char) => char.toUpperCase())}</span>
          </div>
        ))}
      </div>
    </div>
  );
};

export default CarouselCategory;
