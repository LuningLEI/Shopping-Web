import { MagnifyingGlassIcon } from "@heroicons/react/24/outline";
import { useRef, useState, useEffect } from "react";
import { useNavigate, createSearchParams } from "react-router-dom";

import { callAPI, getAPI } from "../utils/CallApi";

const Search = () => {
  const [suggestions, setSuggestions] = useState(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [category, setCategory] = useState("All");
  const [options, setOptions] = useState([]);
  const inputRef = useRef(null);
  const navigate = useNavigate();

  const onHandleSubmit = (e) => {
    if (e) e.preventDefault();

    navigate({
      pathname: "search",
      search: `${createSearchParams({
        category,
        searchTerm,
      })}`,
    });

    setSearchTerm("");
    setCategory("All");
  };

  const getSuggestions = () => {
    callAPI(`data/suggestions.json`).then((suggestionResults) => {
      setSuggestions(suggestionResults);
    });
  };

  const getCategories = async () => {
    try {
      const response = await getAPI("/categories");
      setOptions(response.data);
    } catch (error) {
      console.error("Error fetching options:", error);
    }
  };

  useEffect(() => {
    getSuggestions();
    getCategories();
  }, []);

  const handleSuggestionClick = (title) => {
    setSearchTerm(title);
    inputRef.current?.focus(); // Refocus input after click
  };

  return (
    <div className="w-full relative">
      <div className="flex flex-row items-stretch bg-white rounded overflow-hidden shadow-sm">
        {/* Dropdown */}
        <select
          onChange={(e) => setCategory(e.target.value)}
          className="hidden sm:block p-2 bg-gray-300 text-black border-b sm:border-b-0 sm:border-r text-xs sm:text-sm"
        >
          <option>All</option>
          {options.map((option, index) => (
            <option key={index} value={option}>
              {option.replace(/-/g, " ").replace(/\b\w/g, (char) => char.toUpperCase())}
            </option>
          ))}
        </select>

        {/* Search Input */}
        <input
          ref={inputRef}
          className="flex-1 h-10 px-3 text-black text-sm outline-none"
          type="text"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              onHandleSubmit(e);
            }
          }}
          placeholder="Search products..."
        />

        {/* Search Button */}
        <button
          onClick={(e) => onHandleSubmit(e)}
          className="w-12 bg-gray-300 flex items-center justify-center hover:bg-gray-400 transition"
        >
          <MagnifyingGlassIcon className="h-5 w-5 stroke-slate-900" />
        </button>
      </div>

      {/* Suggestions */}
      {suggestions && (
        <div className="bg-white text-black w-full z-40 absolute border border-gray-200 rounded-b shadow">
          {suggestions
            .filter((suggestion) => {
              const currentSearchTerm = searchTerm.toLowerCase();
              const title = suggestion.title.toLowerCase();
              return (
                currentSearchTerm &&
                title.includes(currentSearchTerm) &&
                title !== currentSearchTerm
              );
            })
            .slice(0, 10)
            .map((suggestion) => (
              <div
                key={suggestion.id}
                onClick={() => handleSuggestionClick(suggestion.title)}
                className="px-3 py-2 hover:bg-gray-100 cursor-pointer text-sm"
              >
                {suggestion.title}
              </div>
            ))}
        </div>
      )}
    </div>
  );
};

export default Search;
