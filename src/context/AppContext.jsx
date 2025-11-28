import { useContext, useState, createContext, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { dummyProducts } from "../assets/assets";
import toast from "react-hot-toast";

const AppContext = createContext();

export const AppContextProvider = ({ children }) => {
  const currency = import.meta.env.VITE_CURRENCY;
  const navigate = useNavigate();

  const [user, setUser] = useState(null);
  const [isSeller, setIsSeller] = useState(false);
  const [showUserLogin, setShowUserLogin] = useState(false);
  const [products, setProducts] = useState([]);
  const [cartItems, setCartItems] = useState({});
  const [searchQuery, setSearchQuery] = useState("");

  // Wrap in useCallback to stabilize function reference
  const fetchProducts = useCallback(() => {
    setProducts(dummyProducts);
  }, []); // Empty dependency array since dummyProducts is imported

  const addToCart = useCallback((itemId) => {
    setCartItems((prevCartItems) => {
      let cartData = structuredClone(prevCartItems);

      if (cartData[itemId]) {
        cartData[itemId] += 1;
      } else {
        cartData[itemId] = 1;
      }

      toast.success("Added to cart");
      return cartData;
    });
  }, []);

  const updateCartItem = useCallback((itemId, quantity) => {
    setCartItems((prevCartItems) => {
      let cartData = structuredClone(prevCartItems);
      cartData[itemId] = quantity;
      toast.success("Cart Updated");
      return cartData;
    });
  }, []);

  const removeFromCart = useCallback((itemId) => {
    setCartItems((prevCartItems) => {
      let cartData = structuredClone(prevCartItems);

      if (cartData[itemId]) {
        cartData[itemId] -= 1;
        if (cartData[itemId] === 0) {
          delete cartData[itemId];
        }
      }

      toast.success("Removed From Cart");
      return cartData;
    });
  }, []);

  const getCartCount = useCallback(() => {
    let totalCount = 0;
    for (const item in cartItems) {
      totalCount += cartItems[item];
    }
    return totalCount;
  }, [cartItems]);

  const getCartAmount = useCallback(() => {
    let totalAmount = 0;

    for (const itemId in cartItems) {
      const itemInfo = products.find((p) => p._id === itemId);
      if (itemInfo) {
        totalAmount += cartItems[itemId] * itemInfo.offerPrice;
      }
    }

    return Math.floor(totalAmount * 100) / 100;
  }, [cartItems, products]);

  useEffect(() => {
    fetchProducts();
  }, [fetchProducts]); // Now includes fetchProducts in dependencies

  const value = {
    navigate,
    user,
    setUser,
    isSeller,
    setIsSeller,
    showUserLogin,
    setShowUserLogin,
    products,
    currency,
    addToCart,
    updateCartItem,
    removeFromCart,
    cartItems,
    searchQuery,
    setSearchQuery,
    getCartAmount,
    getCartCount,
    fetchProducts, // Added in case you need to refetch products elsewhere
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
};

// Hook
export const useAppContext = () => useContext(AppContext);