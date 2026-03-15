import { useParams } from "react-router-dom";
import { useState, useEffect } from "react";
import { ProductDetails, ProductImageGallery } from "./";
import { US_CURRENCY } from "../utils/constants";
import { getAPI, postAPI } from "../utils/CallApi";
import { useNavigate } from "react-router-dom";
import { useContext } from "react";
import { Context } from "./Context";
import Snackbar from "@mui/material/Snackbar";
import Alert from "@mui/material/Alert";

const ProductPage = () => {
  const { id } = useParams();
  const [product, setProduct] = useState(null);
  const [productImages, setProductImages] = useState(null);
  const [productHigh, setProductHigh] = useState(null);
  const [selectedSizeIndex, setSelectedSizeIndex] = useState(0);
  const [quantity, setQuantity] = useState(1);
  const { user, setUser } = useContext(Context);
  const navigate = useNavigate();
  const [snackbar, setSnackbar] = useState({
    open: false,
    message: "",
    severity: "success",
  });
  const handleSnackbarClose = (event, reason) => {
    if (reason === "clickaway") return;
    setSnackbar((prev) => ({ ...prev, open: false }));
  };

  const parseJsonArray = (value) => {
    if (!value) return [];
    if (Array.isArray(value)) return value;
    try {
      const parsed = JSON.parse(value);
      return Array.isArray(parsed) ? parsed : [];
    } catch (error) {
      return [];
    }
  };

  const toStringList = (value) => {
    const jsonArray = parseJsonArray(value);
    if (jsonArray.length > 0) {
      return jsonArray.map((item) => String(item).trim()).filter(Boolean);
    }
    if (typeof value !== "string") return [];
    return value
      .replace(/\n/g, ";")
      .split(";")
      .map((part) => part.trim())
      .filter(Boolean);
  };

  const getProduct = (id) => {
    getAPI(`/product/details?product_id=${id}`).then((productResults) => {
      setProduct(productResults.data);
      setProductImages(parseJsonArray(productResults.data.images));
      setProductHigh(productResults.data.high_r = productResults.data.high_r);
    });
  };
  // console.log("user in product page", user)
  const addToCart = async (user, product_id, quantity, selectedSize, selectedUnitPrice) => {
  try {
    if (!user?.user_id) {
      setSnackbar({
        open: true,
        message: "Please log in first!",
        severity: "error",
      });
      return;
    }

    await postAPI(`/cart/add`, {
      user_id: user.user_id,
      product_id: product_id,
      quantity: quantity,
      selected_size: selectedSize,
      unit_price: selectedUnitPrice,
    });

    setSnackbar({
      open: true,
      message: "Product added to cart successfully!",
      severity: "success",
    });

    // Optionally delay before navigating
    setTimeout(() => {
      navigate("/checkout");
    }, 1000);

  } catch (error) {
    console.error("Add to cart error:", error);
    setSnackbar({
      open: true,
      message: "Failed to add product to cart. Please try again.",
      severity: "error",
    });
  }
};

  useEffect(() => {
    getProduct(id);
  }, [id]);

  useEffect(() => {
    setSelectedSizeIndex(0);
  }, [id, product?.product_id]);

  if (!product?.name) return <h1>Loading Product ...</h1>;
  const kitIncludes = parseJsonArray(product.kit_includes);

  const toNumber = (value) => {
    if (typeof value === "number") return value;
    if (typeof value === "string") {
      const firstNumber = value.match(/-?\d[\d,]*(?:\.\d+)?/);
      if (!firstNumber) return 0;
      const parsed = Number(firstNumber[0].replace(/,/g, ""));
      return Number.isFinite(parsed) ? parsed : 0;
    }
    return 0;
  };

  const sizeOptions = toStringList(product.size);
  const priceOptions = toStringList(product.price);
  const hasVariantPricing =
    sizeOptions.length > 0 &&
    priceOptions.length > 0 &&
    sizeOptions.length === priceOptions.length;

  const selectedPrice = hasVariantPricing
    ? toNumber(priceOptions[selectedSizeIndex])
    : toNumber(priceOptions[0] || product.price);

  function cleanDescription(description) {
    if (!description) return { cleanedDescription: '', imageUrls: [] };
    const imgMatches = [...description.matchAll(/<img[^>]*src=["']([^"']+)["'][^>]*>/g)];
    const imageUrls = imgMatches.map(match => match[1]);
    //console.log(imageUrls);
    let cleaned = description.replace(/<img[^>]*>/g, '');
    cleaned = cleaned.replace(/<sup>\+<\/sup>/g, '⁺')
                    .replace(/<sup>TM<\/sup>/gi, '™')
                    .replace(/<sup>(.*?)<\/sup>/g, (_, sup) => sup)
                    .replace(/<sup>(\d+)<\/sup>/g, '^$1')
                    .replace(/&gt;/g, '>');
    const linkMatches = description.match(/<a\s+href="([^"]+)">([^<]+)<\/a>/);
    cleaned = cleaned.replace(/<[^>]+>/g, '');   
    return {
      cleanedDescription: cleaned,
      imageUrls: imageUrls
    };
  }
  
  const { cleanedDescription, imageUrls } = cleanDescription(product.description);

  return (
    product && (
      <div className="min-h-screen bg-ac-background">
        <div className="w-full max-w-screen-xl mx-auto p-4">
          <div className="grid grid-cols-1 lg:grid-cols-10 gap-4">
            {/* Left */}
            <div className="hidden lg:flex lg:col-span-3 p-4 rounded bg-white justify-center">
              {productImages?.length > 0 && (
                <div className="w-full max-w-xs">
                  <ProductImageGallery images={productImages} high_r={productHigh}/>
                </div>
              )}
            </div>
    
            {/* Middle: Product Details */}
            <div className="lg:col-span-5 p-4 rounded bg-white divide-y divide-gray-400">
              <div className="mb-4">
                <ProductDetails product={product} ratings={true} />
              </div>
              <div className="text-base sm:text-lg mt-4">Catelog number: {product.vendor_product_number}</div>
              {/* Description, Images */}
              <div className="text-base sm:text-lg mt-3">
                {cleanedDescription}
                <div className="lg:hidden sm:flex col-span-3 p-4 rounded bg-white flex justify-center">
                  {productImages?.length > 0 && (
                    <div className="w-full max-w-xs">
                      <ProductImageGallery images={productImages} high_r={productHigh}/>                     
                    </div>
                  )}
                </div>
                {imageUrls.length > 0 && (
                  <div className="flex flex-col gap-4 justify-center items-center mt-4">
                    {imageUrls.map((url, index) => (
                      <img
                        key={index}
                        src={url}
                        alt={`Description ${index + 1}`}
                        className="w-3/4 object-contain"
                      />
                    ))}
                  </div>
                )}
                {/* Kit Includes */}
                {kitIncludes?.length > 0 && (
                  <div className="mt-6">
                    <h3 className="text-lg font-semibold mb-2 text-center">Kit includes:</h3>
                    <table className="w-full border border-black border-collapse text-sm">
                      <thead className="bg-gray-100">
                        <tr>
                          <th className="border border-black px-2 py-1">Items</th>
                          <th className="border border-black px-2 py-1">Quantity</th>
                        </tr>
                      </thead>
                      <tbody>
                        {kitIncludes.map((kit, index) => (
                          <tr key={index}>
                            <td className="border border-black px-2 py-1 text-center">{kit.item}</td>
                            <td className="border border-black px-2 py-1 text-center">{kit.quantity}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
    
            {/* Right */}
            <div className="lg:col-span-2 p-4 rounded bg-white">
              <div className="text-xl sm:text-2xl text-black font-semibold text-right lg:text-left">
                {US_CURRENCY.format(selectedPrice)}
              </div>

              {hasVariantPricing && (
                <div className="mt-4">
                  <div className="text-sm font-semibold text-gray-900 mb-2">Size</div>
                  <div className="flex flex-wrap gap-2">
                    {sizeOptions.map((size, index) => (
                      <button
                        key={`${size}-${index}`}
                        type="button"
                        onClick={() => setSelectedSizeIndex(index)}
                        className={`px-3 py-1 border rounded text-sm ${
                          selectedSizeIndex === index
                            ? "bg-ac-blue text-white border-ac-blue"
                            : "bg-white text-black border-gray-400"
                        }`}
                      >
                        {size}
                      </button>
                    ))}
                  </div>
                </div>
              )}
    
              <div className="text-base sm:text-lg text-green-700 font-semibold mt-2">
                In Stock
              </div>
    
              <div className="hidden sm:block w-full my-4">
                <label htmlFor="quantity" className="block text-sm font-medium text-gray-900 mb-1">
                  Quantity
                </label>
                <input
                  type="number"
                  id="quantity"
                  value={quantity}
                  onChange={(e) => {
                    const value = Number(e.target.value);
                    if (value > 0) setQuantity(value);
                  }}
                  className="w-full p-2 border border-gray-400 rounded bg-gray-200 text-black"
                />
              </div>
              <div className="sm:hidden w-full my-4">
                <label htmlFor="quantity" className="block text-sm font-medium text-gray-900 mb-1">
                  Quantity
                </label>
                <div className="grid grid-cols-3 w-24 mt-3 text-center text-lg">
                    <div
                      className="bg-gray-400 rounded cursor-pointer"
                      onClick={() =>{
                        if(quantity>1){
                          setQuantity(Number(quantity) - 1);  
                        }}
                      }                                                               
                    >
                      -
                    </div>
                    <div className="bg-gray-200">{quantity}</div>
                    <div
                      className="bg-gray-400 rounded cursor-pointer"
                      onClick={() =>
                        setQuantity(Number(quantity) + 1)
                      }
                    >
                      +
                    </div>
                  </div>
              </div>
              
              <button
                onClick={() =>
                  addToCart(
                    user,
                    product.product_id,
                    quantity,
                    hasVariantPricing ? sizeOptions[selectedSizeIndex] : null,
                    selectedPrice
                  )
                }
                className="btn w-full"
              >
                Add to Cart
              </button>
            </div>
          </div>
        </div>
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
      </div>
    )
    
  );
};

export default ProductPage;
