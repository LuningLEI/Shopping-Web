import { ProductBadge, ProductRatings } from "./";

const ProductDetails = ({ product, ratings }) => {
  return (
    <div className="mb-1">
      <div className="text-xl xl:text-2xl font-medium mb-1">
        {product.name}
      </div>
      {/* <div className="text-sm xl:text-base mb-1">
        by <span className="text-blue-500">{product.brand}</span>
      </div> */}
      {ratings && (
        <div className="text-sm xl:text-base mb-1">
          <ProductRatings
            avgRating={0}
            ratings={product.rating}
          />
        </div>
      )}
      {/* <div>
        <ProductBadge badge={product.badge} />
      </div> */}
    </div>
    
  );
};

export default ProductDetails;
