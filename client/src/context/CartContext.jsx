import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { cartService } from '../services/shoppingServices';
import { useAuth } from './AuthContext';

const CartContext = createContext(null);

export const CartProvider = ({ children }) => {
  const { isAuthenticated, isCustomer } = useAuth();
  const [cart, setCart] = useState(null);
  const [loading, setLoading] = useState(false);

  const itemCount = cart?.sellers?.reduce(
    (sum, group) => sum + group.items.reduce((s, i) => s + i.quantity, 0),
    0
  ) || 0;

  const refreshCart = useCallback(async () => {
    if (!isAuthenticated || !isCustomer) {
      setCart(null);
      return;
    }
    setLoading(true);
    try {
      const { cart: fetchedCart } = await cartService.getCart();
      setCart(fetchedCart);
    } catch (err) {
      // silent - cart is non-critical on load failure
    } finally {
      setLoading(false);
    }
  }, [isAuthenticated, isCustomer]);

  useEffect(() => {
    refreshCart();
  }, [refreshCart]);

  const addToCart = async (productId, quantity = 1) => {
    const { cart: updatedCart } = await cartService.addToCart(productId, quantity);
    setCart(updatedCart);
    return updatedCart;
  };

  const updateItem = async (itemId, quantity) => {
    const { cart: updatedCart } = await cartService.updateItem(itemId, quantity);
    setCart(updatedCart);
  };

  const removeItem = async (itemId) => {
    const { cart: updatedCart } = await cartService.removeItem(itemId);
    setCart(updatedCart);
  };

  const clearCartLocal = () => setCart(null);

  const value = { cart, loading, itemCount, refreshCart, addToCart, updateItem, removeItem, clearCartLocal };

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
};

export const useCart = () => {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart must be used within a CartProvider');
  return ctx;
};
