import { Swiper, SwiperSlide } from "swiper/react";
import { Navigation } from "swiper/modules";
import { Link } from "react-router-dom";
import ProductCard from "./ProductCard";
import "swiper/css";
import "swiper/css/navigation";
import { getAPI, handleProductClick } from "../utils/CallApi";
import { useState, useEffect } from "react";
import { useContext } from 'react';
import { Context } from './Context';

const fetchProducts = async (user_id) => {
  try {
    const response = await getAPI(`/recommendations?user_id=${user_id}`);
    return response.data;
  } catch (error) {
    console.error("Failed to fetch products", error);
    return [];
  }
};

const ProductRecommendation = () => {
  const [products, setProducts] = useState([]);
  const [isFetched, setIsFetched] = useState(false);
  const { user, setUser } = useContext(Context);
  console.log("user in recommendation", user);
  useEffect(() => {
    const getProducts = async () => {
      if (!isFetched) {
        const data = await fetchProducts(user? user.user_id: 1);
        setProducts(data);
        setIsFetched(true);
      }
    };

    getProducts();
    console.log(products)
  }, [isFetched]);
 
  return (
    <div className="bg-white -mt-30">
      <div className="text-2xl font-semibold p-4">Recommendations</div>
      <Swiper spaceBetween={10} navigation={true} modules={[Navigation]} breakpoints={{0:{slidesPerView: 1}, 900: {slidesPerView: 2,},1300: {slidesPerView: 3,},}}>
        {products.length > 0 ? (
          products.map((product, i) => {
            const images = product.images ? JSON.parse(product.images) : [];
            const base64Image = images[0]?.base64;
            return(
              <SwiperSlide key={product.product_id} className="flex justify-center items-center w-full h-full">
                <Link to={`/product/${product.product_id}`} 
                      onClick={() => handleProductClick(user?.user_id ?? 1, product.product_id)} 
                      style={{ width: "75%", height: "100%", display: "block" }}>
                  <ProductCard
                    productName={product.name || `Product ${i}`}
                    productPrice={product.price || "Product Price"}
                    imagePath={base64Image || "../images/product_1_small.jpg"}
                  />
                </Link>
              </SwiperSlide>
            )            
          })
        ) : (
          <p className="p-3">Loading products...</p>
        )}
      </Swiper>
    </div>
  );
};

export default ProductRecommendation;
