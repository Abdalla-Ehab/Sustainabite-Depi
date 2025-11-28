import { useContext, useState, createContext, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { dummyProducts } from "../assets/assets";
import toast from "react-hot-toast";
import axios from "axios";

axios.defaults.withCredentials = true;
axios.defaults.baseURL = import.meta.env.VITE_BACKEND_URL;

// Context
const AppContext = createContext();

export const AppContextProvider = ({ children }) => {
  const currency = import.meta.env.VITE_CURRENCY;

  const navigate = useNavigate();
  const [user, setUser] = useState(null);
  const [isSeller, setIsSeller] = useState(false);
  const [showUserLogin, setShowUserLogin] = useState(false);
  const [products, setProducts] = useState(dummyProducts);

  // Initialize cart from localStorage so refresh doesn't clear it
  const [cartItems, setCartItems] = useState(() => {
    try {
      const raw = localStorage.getItem('cartItems');
      return raw ? JSON.parse(raw) : {};
    } catch (error) {
      console.error('Error loading cart from localStorage:', error);
      return {};
    }
  });
  const [searchQuery, setSearchQuery] = useState("");

  // Fetch user Status
  const fetchUser = useCallback(async () => {
    try {
      const { data } = await axios.get('/api/user/is-auth');
      if (data.success) {
        console.log('[AppContext] is-auth success, user:', data.user);
        setUser(data.user);
        const serverCart = data.user.cartItems || {};
        // Read the current local cart from localStorage to avoid creating a
        // dependency loop between `fetchUser` and `cartItems`.
        let localCart = {};
        try {
          const raw = localStorage.getItem('cartItems');
          localCart = raw ? JSON.parse(raw) : {};
        } catch (e) {
          localCart = {};
          console.log(e);
          
        }
        // Merge server cart with local cart: prioritize local quantities so
        // user actions taken before sync are preserved.
        const merged = { ...serverCart, ...localCart };
        setCartItems(merged);
      } else {
        console.log('[AppContext] is-auth failed:', data);
        setUser(null);
        // keep local cart if unauthenticated
      }
    } catch (error) {
      console.error('fetchUser error:', error);
      setUser(null);
      // Don't reset cartItems here to preserve local cart
    }
  }, []); // no cartItems dependency to avoid re-running on every cart change

  // Fetch Seller Status
  const fetchSeller = useCallback(async () => {
    try {
      const { data } = await axios.get('/api/seller/is-auth');
      setIsSeller(data.success);
    } catch (error) {
      console.error('fetchSeller error:', error);
      setIsSeller(false);
    }
  }, []);

  const fetchProducts = useCallback(async () => {
    try {
      console.log('Axios baseURL:', axios.defaults.baseURL);
      const { data } = await axios.get('/api/product/list');
      // Removed debug log for fetchProducts response
      if (data && data.success) {
        if (Array.isArray(data.products) && data.products.length > 0) {
          // Merge server products with local dummyProducts for any missing categories
          try {
            const serverProducts = data.products;
            // Keep dummy products in addition to server products (dev-friendly), but avoid duplicates by _id
            const serverIds = new Set(serverProducts.map((p) => String(p._id)));
            const extraDummy = dummyProducts.filter((dp) => !serverIds.has(String(dp._id)));
            const merged = [...serverProducts, ...extraDummy];
            setProducts(merged);
          } catch (e) {
            console.warn('Error merging products, falling back to server list', e.message);
            setProducts(data.products);
          }
        } else {
          // Server returned an empty list — keep existing products (do not overwrite with empty array)
        }
        
        // The following code used to directly replace the client products with the server list
        // which caused local `dummyProducts` to disappear when the server returned categories
        // containing any product (or an empty array). It's intentionally kept here as a
        /*
        if (data && data.success) {
          if (Array.isArray(data.products) && data.products.length > 0) {
            // OLD: replace entirely with server products
            setProducts(data.products);
          } else {
            // OLD: fallback to dummyProducts when server returned no products
            setProducts(dummyProducts);
          }
        }
        */
      } else {
        // Server reported failure — fall back to local dummy products
        setProducts(dummyProducts);
        toast.error(data?.message || 'Using local products as fallback');
      }
    } catch (error) {
      console.error('fetchProducts error:', error);
      // If backend call fails (server down or network), fall back to dummy products
      toast.error('Failed to load products from server — using local demo products');
      setProducts(dummyProducts);
    }
  }, []);

  const addToCart = useCallback((itemId) => {
    setCartItems((prevCartItems) => {
      const cartData = { ...prevCartItems }; // Use spread instead of structuredClone for better performance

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
      const cartData = { ...prevCartItems };
      
      if (quantity <= 0) {
        delete cartData[itemId];
        toast.success("Item removed from cart");
      } else {
        cartData[itemId] = quantity;
        toast.success("Cart Updated");
      }
      
      return cartData;
    });
  }, []);

  const removeFromCart = useCallback((itemId) => {
    setCartItems((prevCartItems) => {
      const cartData = { ...prevCartItems };

      if (cartData[itemId]) {
        cartData[itemId] -= 1;
        if (cartData[itemId] <= 0) {
          delete cartData[itemId];
        }
      }

      toast.success("Removed From Cart");
      return cartData;
    });
  }, []);

  const getCartCount = useCallback(() => {
    return Object.values(cartItems).reduce((total, count) => total + count, 0);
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

  // Cart update effect - debounced to avoid too many API calls
  useEffect(() => {
    const updateCart = async () => {
      try {
        const { data } = await axios.post('/api/cart/update', { cartItems });
        if (!data.success) {
          toast.error(data.message);
        }
      } catch (error) {
        console.error('Error updating cart on server:', error);
        toast.error(error.response?.data?.message || error.message);
      }
    };

    if (user) {
      const timeoutId = setTimeout(updateCart, 500); // Debounce to avoid rapid API calls
      return () => clearTimeout(timeoutId);
    }
  }, [cartItems, user]);

  // Persist cart to localStorage so it survives page reloads
  useEffect(() => {
    try {
      localStorage.setItem('cartItems', JSON.stringify(cartItems));
    } catch (error) {
      console.error('Error saving cart to localStorage:', error);
    }
  }, [cartItems]);

  // Initial data fetching (run once on mount)
  useEffect(() => {
    fetchUser();
    fetchSeller();
    fetchProducts();
  }, []); // run only once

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
    axios,
    setCartItems,
    fetchProducts,
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
};

// Hook
export const useAppContext = () => {
  const context = useContext(AppContext);
  if (context === undefined) {
    throw new Error('useAppContext must be used within an AppContextProvider');
  }
  return context;
};