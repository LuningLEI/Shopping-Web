import { useSearchParams, Link } from "react-router-dom";
import { useEffect, useState } from "react";
import { ProductDetails } from "./";
import { getAPI, handleProductClick } from "../utils/CallApi";
import { US_CURRENCY } from "../utils/constants";
import { useContext } from 'react';
import { Context } from './Context';

const SearchResults = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const [products, setProducts] = useState(null);
  const [totalPages, setTotalPages] = useState(1);
  const [currentPage, setCurrentPage] = useState(1);
  const {user} = useContext(Context);
  const category = searchParams.get("category") || "";
  const isAntibodiesCategory = category.toLowerCase() === "antibodies";
  const pageFromParams = Number.parseInt(searchParams.get("page") || "1", 10);
  const safePage = Number.isFinite(pageFromParams) && pageFromParams > 0 ? pageFromParams : 1;
  const searchParamsKey = searchParams.toString();
  const pageSize = 50;

  const parseFirstPrice = (value) => {
    if (typeof value === "number") return value;
    if (Array.isArray(value)) {
      return parseFirstPrice(value[0]);
    }
    if (typeof value === "string") {
      try {
        const parsed = JSON.parse(value);
        if (Array.isArray(parsed) && parsed.length > 0) {
          return parseFirstPrice(parsed[0]);
        }
      } catch (error) {
        // Ignore non-JSON strings and fall back to regex parse below.
      }
      const firstNumber = value.match(/-?\d[\d,]*(?:\.\d+)?/);
      if (firstNumber) {
        const parsed = Number(firstNumber[0].replace(/,/g, ""));
        return Number.isFinite(parsed) ? parsed : 0;
      }
    }
    return 0;
  };

  const getSearchResults = () => {
    const searchTerm = searchParams.get("searchTerm") || "";
    let query = `products/category?`;
    if (category) {
      query += `name=${encodeURIComponent(category)}`;
    }
    if (searchTerm) {
      query += `${category ? "&" : ""}searchTerm=${encodeURIComponent(searchTerm)}`;
    }
    if (isAntibodiesCategory) {
      query += `${category || searchTerm ? "&" : ""}page=${safePage}&limit=${pageSize}`;
    }

    getAPI(query)
      .then((searchResults) => {
        const resultData = searchResults.data;
        if (isAntibodiesCategory && resultData && Array.isArray(resultData.products)) {
          setProducts(resultData.products);
          setCurrentPage(resultData.current_page || safePage);
          setTotalPages(resultData.total_pages || 1);
        } else {
          setProducts(resultData);
          setCurrentPage(1);
          setTotalPages(1);
        }
      })
      .catch((error) => {
        console.error("Failed to fetch products:", error);
      });
  };

  const goToPage = (page) => {
    const nextPage = Math.max(1, page);
    const nextParams = new URLSearchParams(searchParams);
    nextParams.set("page", String(nextPage));
    setSearchParams(nextParams);
  };

  useEffect(() => {
    getSearchResults();
  }, [searchParamsKey, isAntibodiesCategory, safePage]);

  return (
    <div className="w-full max-w-screen-xl mx-auto p-4">
      {products &&
        products.map((product, key) => {
          const images = product.images ? JSON.parse(product.images) : [];
          const base64Image = images[0]?.base64;

          return (
            <Link
              key={key}
              to={`/product/${product.product_id}`}
              onClick={() =>
                handleProductClick(user ? user.user_id : 1, product.product_id)
              }
            >
              <div className="flex flex-col sm:grid sm:grid-cols-12 h-auto gap-2 rounded border mb-2 bg-white hover:bg-gray-100">
                {/* Image Section */}
                <div className="sm:col-span-2 p-4 bg-gray-100 flex justify-center items-center">
                  <img
                    className="h-32 sm:h-full object-contain"
                    src={`${base64Image}`}
                    alt="Search result product"
                  />
                </div>

                {/* Product Info */}
                <div className="sm:col-span-10 p-2 bg-gray-50">
                  <div className="font-medium text-black">
                    <ProductDetails product={product} ratings={true} />
                    <div className="text-xl xl:text-2xl pt-1">
                      {US_CURRENCY.format(parseFirstPrice(product.price))}
                    </div>
                  </div>
                </div>
              </div>
            </Link>
          );
        })}
      {isAntibodiesCategory && totalPages > 1 && (
        <div className="flex items-center justify-center gap-3 mt-6">
          <button
            type="button"
            onClick={() => goToPage(currentPage - 1)}
            disabled={currentPage <= 1}
            className="px-3 py-2 border rounded disabled:opacity-50"
          >
            Prev
          </button>
          <span className="text-sm text-gray-700">
            Page {currentPage} of {totalPages}
          </span>
          <button
            type="button"
            onClick={() => goToPage(currentPage + 1)}
            disabled={currentPage >= totalPages}
            className="px-3 py-2 border rounded disabled:opacity-50"
          >
            Next
          </button>
        </div>
      )}
    </div>

  );
};

export default SearchResults;
