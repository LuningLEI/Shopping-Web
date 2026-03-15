import { Swiper, SwiperSlide } from "swiper/react";
import { Navigation } from "swiper/modules";
import { Link } from "react-router-dom";
import ProductCard from './ProductCard'
import "swiper/css";
import "swiper/css/navigation";
import {handleProductClick, getAPI} from "../utils/CallApi"
import { useEffect, useState, useContext } from "react";
import { Context } from "./Context";
const fetchProducts = async () => {
  try {
    const response = await getAPI("/best_sellers"); 
    return response.data;
  } catch (error) {
    console.error("Failed to fetch products", error);
    return [];
  }
};
const CarouselProduct = () => {
  const [products, setProducts] = useState([]);
  const [isFetched, setIsFetched] = useState(false);
  const { user, setUser } = useContext(Context);
  useEffect(() => {
    const getProducts = async () => {
      if (!isFetched) {
        const data = await fetchProducts();
        setProducts(data.slice(0, 10));
        setIsFetched(true);
      }
    };

    getProducts();
    console.log(products)
  }, [isFetched]);

  return (
    <div className="bg-white -mt-30">
      <div className="text-2xl font-semibold p-4">Best Sellers</div>
      <Swiper spaceBetween={10} navigation={true} observer={true} modules={[Navigation]} breakpoints={{0: {slidesPerView: 1}, 900: {slidesPerView: 2,},1300: {slidesPerView: 3,},}}>
        {products.length > 0 ? (
          products.map((product, i) => {
            const images = product.images ? JSON.parse(product.images) : [];
            const base64Image = images[0]?.base64;
            return (
              <SwiperSlide key={product.product_id || i} className="flex justify-center items-center w-full h-full">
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

export default CarouselProduct;
