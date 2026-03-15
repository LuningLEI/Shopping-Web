import { Link } from "react-router-dom";
import { useEffect, useState } from "react";
import { ProductDetails } from ".";
import { getAPI, handleProductClick } from "../utils/CallApi";
import { US_CURRENCY } from "../utils/constants";
import { useContext } from 'react';
import { Context } from './Context';
const fetchProducts = async (id) => {
  try {
    const response = await getAPI(`/browse?user_id=${id}`); 
    console.log(response);
    return response.data;
  } catch (error) {
    console.error("Failed to fetch products", error);
    return [];
  }
};
function BrowsingHistory() {
  const [products, setProducts] = useState([]);
    const [isFetched, setIsFetched] = useState(false);
    const { user, setUser } = useContext(Context);
    useEffect(() => {
      const getProducts = async () => {
        if (!isFetched) {
          const data = await fetchProducts(user.user_id);
          setProducts(data.slice(0, 10));
          setIsFetched(true);
        }
      };
  
      getProducts();
      console.log(products)
    }, [isFetched]);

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
                      {US_CURRENCY.format(product.price)}
                    </div>
                  </div>
                </div>
              </div>
            </Link>
          );
        })}
    </div>

  );
}

export default BrowsingHistory;