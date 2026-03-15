import { Link } from "react-router-dom";
import { ProductDetails } from "./";
import { US_CURRENCY } from "../utils/constants";
import { useState, useEffect } from "react";
import { getAPI, postAPI, handleProductClick } from "../utils/CallApi";
import { useContext } from 'react';
import { Context } from './Context';
import PayPal from "./PayPal";
import { SiShopify } from "react-icons/si";

const fetchCart = async (userID) => {
  try {
    const response = await getAPI(`/cart/view?user_id=${encodeURIComponent(userID)}`);
    return response.data;
  } catch (error) {
    console.error("Failed to fetch products", error);
    return [];
  }
};

const Checkout = () => {
  const [products, setProducts] = useState([]);
  const [isFetched, setIsFetched] = useState(false);
  const [subtotal, setSubtotal] = useState(0);
  const [itemsNumber, setItemsNumber] = useState(0);
  const [showModal, setShowModal] = useState(false);
  const {user, setUser, cartSum, setCartSum} = useContext(Context); 
  const [checkoutUrl, setCheckoutUrl] = useState(null);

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

  const getUnitPrice = (product) => {
    const storedUnitPrice = Number(product.unit_price);
    if (Number.isFinite(storedUnitPrice) && storedUnitPrice > 0) {
      return storedUnitPrice;
    }

    const sizeOptions = toStringList(product.size_options);
    const priceOptions = toStringList(product.price);
    const hasVariantPricing =
      sizeOptions.length > 0 &&
      priceOptions.length > 0 &&
      sizeOptions.length === priceOptions.length;

    if (hasVariantPricing) {
      const selectedSize = product.selected_size || sizeOptions[0];
      const selectedIndex = sizeOptions.findIndex((size) => size === selectedSize);
      const fallbackIndex = selectedIndex >= 0 ? selectedIndex : 0;
      return toNumber(priceOptions[fallbackIndex]);
    }

    return toNumber(product.price);
  };

  const handleCheckout = async (paymentOption) => {
    try {
      await postAPI('/checkout', { user_id: user.user_id });
      alert("Checkout successfully");
      window.location.reload()
    } catch (error) {
      console.error("Failed to initiate checkout:", error);
      alert("Failed to Checkout");
    }
  };

  // useEffect(() => {
  //   const storedUser = localStorage.getItem('user');
  //   if (storedUser) {
  //     setUser(JSON.parse(storedUser));
  //   }
  //   setLoading(false);
  // }, []);


  const removeFromCart = async (userID, product_id, currentProducts) => {
    try {
      // Call backend to remove the product.
      await postAPI(`/cart/remove`, { user_id: userID, product_id });
  
      // Filter out the removed product.
      const updatedProducts = currentProducts.filter(
        (product) => product.product_id !== product_id
      );
  
      const { total, count } = calculateCart(updatedProducts);
  
      setProducts(updatedProducts);
      setItemsNumber(count);
      setSubtotal(total);
      setCartSum(count);
      console.log("Product removed:", updatedProducts);
    } catch (error) {
      console.error("Failed to remove product", error);
    }
  };
  
  const incrementInCart = async (userID, product_id, qty, type) => {
    try {
      // Update the backend cart.
      if (type === "increase") {
        await postAPI(`/cart/add`, { user_id: userID, product_id, quantity: 1 });
      } else if (type === "decrease" && qty > 0) {
        await postAPI(`/cart/add`, { user_id: userID, product_id, quantity: -1 });
      }
  
      // Create an updated array of products.
      const updatedProducts = products.map((product) => {
        if (product.product_id === product_id) {
          let newQuantity =
            type === "increase"
              ? product.quantity + 1
              : product.quantity > 0
              ? product.quantity - 1
              : 0;
          return { ...product, quantity: newQuantity };
        }
        return product;
      });
  
      // Remove any product with a quantity of 0.
      const finalProducts = updatedProducts.filter((product) => product.quantity > 0);
  
      // If the product was reduced to 0, ensure the backend is updated via removeFromCart.
      if (finalProducts.length < updatedProducts.length) {
        await removeFromCart(userID, product_id, updatedProducts);
        return true;
      }
  
      const { total, count } = calculateCart(finalProducts);
  
      setProducts(finalProducts);
      setItemsNumber(count);
      setSubtotal(total);
      setCartSum(count);
  
      console.log(`${type} successfully`);
      return true;
    } catch (error) {
      console.error(error);
      return false;
    }
  };
  
  const calculateCart = (products) => {
    console.log("calculate");
    if (!products || products.length === 0) {
      return { total: 0, count: 0 };
    }
    return products.reduce(
      (acc, product) => {
        const price = Number(getUnitPrice(product) * product.quantity) || 0;
        const quantity = Number(product.quantity) || 0;
        return {
          total: acc.total + price,
          count: acc.count + quantity,
        };
      },
      { total: 0, count: 0 }
    );
  };

  const updateCartVariant = async (product, nextSize) => {
    const sizeOptions = toStringList(product.size_options);
    const priceOptions = toStringList(product.price);
    if (sizeOptions.length === 0 || priceOptions.length === 0 || sizeOptions.length !== priceOptions.length) {
      return;
    }

    const nextIndex = sizeOptions.findIndex((size) => size === nextSize);
    if (nextIndex < 0) return;
    const nextUnitPrice = toNumber(priceOptions[nextIndex]);

    try {
      await postAPI(`/cart/update_variant`, {
        user_id: user.user_id,
        product_id: product.product_id,
        selected_size: nextSize,
        unit_price: nextUnitPrice,
      });

      const updatedProducts = products.map((item) =>
        item.product_id === product.product_id
          ? { ...item, selected_size: nextSize, unit_price: nextUnitPrice }
          : item
      );
      const { total, count } = calculateCart(updatedProducts);
      setProducts(updatedProducts);
      setSubtotal(total);
      setItemsNumber(count);
      setCartSum(count);
    } catch (error) {
      console.error("Failed to update cart variant", error);
    }
  };
  const handleShopifyCheckout = async () => {
    try {
      const res = await getAPI(`/api/shopify/checkout?user_id=${user.user_id}`);
      console.log(res);
      setCheckoutUrl(res.data.checkout_url);
      window.open(res.data.checkout_url, "_blank"); 
    } catch (e) {
      alert("Error getting checkout URL");
    }
  };
  
  useEffect(() => {
    const getProducts = async () => {
      if (user && user.user_id && !isFetched) {
        const data = await fetchCart(user.user_id);
        setProducts(data);
        setIsFetched(true);
  
        const { total, count } = calculateCart(data);
        setItemsNumber(count);
        setSubtotal(total);
        setCartSum(count);
      }
    };
    getProducts();
  }, [user, isFetched]);

  return (
    <div className="min-h-screen bg-ac-background">
      <div className="w-full max-w-screen-xl mx-auto px-4 pt-8">
        <div className="grid grid-cols-1 lg:grid-cols-8 gap-6">
          {/* Products Section */}
          <div className="lg:col-span-6 bg-white rounded p-4">
            <div className="text-xl sm:text-2xl xl:text-3xl mb-4">Shopping Cart</div>

            {products.map((product) => {
              const images = parseJsonArray(product.images);
              const base64Image = images[0]?.base64;
              const sizeOptions = toStringList(product.size_options);
              const priceOptions = toStringList(product.price);
              const hasVariantPricing =
                sizeOptions.length > 0 &&
                priceOptions.length > 0 &&
                sizeOptions.length === priceOptions.length;
              const selectedSize = product.selected_size || (hasVariantPricing ? sizeOptions[0] : "");

              return (
                <div key={product.product_id} className="mb-4 border-b pb-4">
                  <div className="flex flex-col sm:flex-row gap-4">
                    {/* Image */}
                    <div className="w-full sm:w-1/4 flex justify-center">
                      <Link to={`/product/${product.product_id}`} onClick={() => handleProductClick(user?.user_id ?? 1, product.product_id)}>
                        <img
                          className="w-24 h-24 object-contain"
                          src={`${base64Image}`}
                          alt="Checkout product"
                        />
                      </Link>
                    </div>

                    {/* Info */}
                    <div className="flex-1">
                      <Link to={`/product/${product.product_id}`} onClick={() => handleProductClick(user?.user_id ?? 1, product.product_id)}>
                        <ProductDetails product={product} ratings={false} />
                      </Link>

                      <button
                        className="text-sm font-semibold text-blue-500 mt-2"
                        onClick={() => removeFromCart(user.user_id, product.product_id, products)}
                      >
                        Delete
                      </button>

                      {hasVariantPricing && (
                        <div className="mt-3">
                          <label className="text-sm font-semibold text-gray-900 mr-2">Size</label>
                          <select
                            className="border rounded px-2 py-1 text-sm"
                            value={selectedSize}
                            onChange={(e) => updateCartVariant(product, e.target.value)}
                          >
                            {sizeOptions.map((size) => (
                              <option key={`${product.product_id}-${size}`} value={size}>
                                {size}
                              </option>
                            ))}
                          </select>
                        </div>
                      )}

                      {/* Quantity Controls */}
                      <div className="grid grid-cols-3 w-24 mt-3 text-center text-lg">
                        <div
                          className="bg-gray-400 rounded cursor-pointer"
                          onClick={() =>
                            incrementInCart(user.user_id, product.product_id, product.quantity, "decrease")
                          }
                        >
                          -
                        </div>
                        <div className="bg-gray-200">{product.quantity}</div>
                        <div
                          className="bg-gray-400 rounded cursor-pointer"
                          onClick={() =>
                            incrementInCart(user.user_id, product.product_id, product.quantity, "increase")
                          }
                        >
                          +
                        </div>
                      </div>
                    </div>

                    {/* Price */}
                    <div className="text-lg font-bold sm:text-right">
                      {US_CURRENCY.format(getUnitPrice(product))}
                    </div>
                  </div>
                </div>
              );
            })}

            {/* Subtotal */}
            <div className="text-right text-lg font-semibold mt-4">
              Subtotal ({itemsNumber} items):{" "}
              <span className="text-black">{US_CURRENCY.format(subtotal)}</span>
            </div>
          </div>

          {/* Checkout Section */}
          <div className="lg:col-span-2 bg-white rounded p-4 h-fit">
            <div className="text-base sm:text-lg mb-4">
              Subtotal ({itemsNumber} items):{" "}
              <span className="font-semibold">{US_CURRENCY.format(subtotal)}</span>
            </div>

            <button className="btn w-full" onClick={() => setShowModal(true)}>
              Checkout
            </button>

            {/* Checkout Modal */}
            {showModal && (
              <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
                <div className="bg-white p-6 rounded shadow-lg w-11/12 max-w-md text-center">
                  <PayPal
                    totalAmount={subtotal}
                    description="Description"
                    id={user.user_id}
                    onClose={() => setShowModal(false)}
                  />
                  {/* <button
                    className="btn w-full flex items-center justify-center text-lg"
                    onClick={handleShopifyCheckout}
                  >
                    <SiShopify size={24} />
                    Shopify
                  </button> */}
                  <button onClick={() => setShowModal(false)} className="btn cancel-btn text-lg">Cancel</button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>

  );
};

export default Checkout;
