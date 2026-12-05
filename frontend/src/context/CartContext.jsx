import {  createContext, useState, useEffect  } from "react";

// eslint-disable-next-line react-refresh/only-export-components
export const CartContext = createContext();

export const CartProvider = ({ children }) => {
  const [cartItems, setCartItems] = useState(() => {
    try {
      const saved = localStorage.getItem("cart");
      return saved ? JSON.parse(saved) : [];
    } catch (_e) {
      return [];
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem("cart", JSON.stringify(cartItems));
    } catch (e) {
      console.error("Failed to save cart to localStorage", e);
    }
  }, [cartItems]);

  const addToCart = (meal, quantity = 1) => {
    const targetHotelId = meal.hotelUserId ?? meal.hotelId ?? null;
    let shouldReplaceOtherKitchen = false;
    if (
      cartItems.length > 0 &&
      cartItems[0].hotelId != null &&
      targetHotelId != null &&
      String(cartItems[0].hotelId) !== String(targetHotelId)
    ) {
      if (
        typeof window !== "undefined" &&
        !window.confirm(
          "Your cart has items from another partner kitchen. Replace your cart with this item?"
        )
      ) {
        return false;
      }
      shouldReplaceOtherKitchen = true;
    }

    setCartItems((prev) => {
      const base = shouldReplaceOtherKitchen ? [] : prev;
      const existing = base.find((item) => item.mealId === meal.id);
      if (existing) {
        return base.map((item) =>
          item.mealId === meal.id
            ? { ...item, quantity: item.quantity + quantity }
            : item
        );
      }
      return [
        ...base,
        {
          mealId: meal.id,
          mealName: meal.name,
          price: meal.price || 0,
          calories: meal.calories || 0,
          hotelId: targetHotelId,
          quantity,
        },
      ];
    });
    return true;
  };

  const removeFromCart = (mealId) => {
    setCartItems((prev) => prev.filter((item) => item.mealId !== mealId));
  };

  const updateQuantity = (mealId, quantity) => {
    if (quantity <= 0) {
      removeFromCart(mealId);
      return;
    }
    setCartItems((prev) =>
      prev.map((item) =>
        item.mealId === mealId ? { ...item, quantity } : item
      )
    );
  };

  const clearCart = () => setCartItems([]);

  const totalAmount = cartItems.reduce(
    (sum, item) => sum + item.price * item.quantity,
    0
  );

  const totalCalories = cartItems.reduce(
    (sum, item) => sum + (item.calories || 0) * item.quantity,
    0
  );

  return (
    <CartContext.Provider
      value={{
        cartItems,
        addToCart,
        removeFromCart,
        updateQuantity,
        clearCart,
        totalAmount,
        totalCalories,
      }}
    >
      {children}
    </CartContext.Provider>
  );
};
