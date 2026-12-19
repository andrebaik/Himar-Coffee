import React, { createContext, useContext, useState, useEffect, useRef } from 'react';
import toast from 'react-hot-toast';
import { getMenuImage } from '../../lib/media.js';

const CartContext = createContext(null);

const STORAGE_KEY_ITEMS = 'himar_cart_items';
const STORAGE_KEY_NOTE = 'himar_cart_note';
const MAX_ITEM_QUANTITY = 200;

export function CartProvider({ children }) {
  const [items, setItems] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY_ITEMS);
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const [note, setNote] = useState(() => {
    try {
      return localStorage.getItem(STORAGE_KEY_NOTE) || '';
    } catch {
      return '';
    }
  });

  const [isOpen, setIsOpen] = useState(false);
  const itemsRef = useRef(items);
  itemsRef.current = items;

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_ITEMS, JSON.stringify(items));
    } catch {
      // ignore
    }
  }, [items]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_NOTE, note);
    } catch {
      // ignore
    }
  }, [note]);

  const addToCart = (menu, variant = null, quantity = 1) => {
    const variantName = variant?.name || null;
    const extraPrice = variant?.extra_price || 0;
    const safeQuantity = Math.max(1, Math.min(MAX_ITEM_QUANTITY, quantity));

    const alreadyInCart = itemsRef.current.some(
      (i) => i.menu_id === menu.id && (i.variant || null) === variantName
    );

    setItems((prev) => {
      const existingIndex = prev.findIndex(
        (i) => i.menu_id === menu.id && (i.variant || null) === variantName
      );

      if (existingIndex > -1) {
        const next = [...prev];
        const nextQty = Math.min(MAX_ITEM_QUANTITY, next[existingIndex].quantity + safeQuantity);
        next[existingIndex] = { ...next[existingIndex], quantity: nextQty };
        return next;
      }

      return [
        ...prev,
        {
          menu_id: menu.id,
          name: menu.name,
          price: menu.price,
          category: menu.category,
          variant: variantName,
          extra_price: extraPrice,
          quantity: safeQuantity,
          image_url: getMenuImage(menu),
        },
      ];
    });

    const toastId = `cart-add-${menu.id}-${variantName || 'default'}`;
    if (alreadyInCart) {
      toast.success(`Jumlah ${menu.name} diperbarui di keranjang`, { id: toastId });
    } else {
      toast.success(`${menu.name} ditambahkan ke keranjang`, { id: toastId });
    }
  };

  const updateQuantity = (menu_id, variant, delta) => {
    setItems((prev) => {
      return prev
        .map((item) => {
          if (item.menu_id === menu_id && (item.variant || null) === (variant || null)) {
            const nextQty = item.quantity + delta;
            if (nextQty <= 0) return null;
            return { ...item, quantity: Math.min(MAX_ITEM_QUANTITY, nextQty) };
          }
          return item;
        })
        .filter(Boolean);
    });
  };

  const removeFromCart = (menu_id, variant) => {
    setItems((prev) =>
      prev.filter(
        (i) => !(i.menu_id === menu_id && (i.variant || null) === (variant || null))
      )
    );
    toast.success('Item dihapus dari keranjang', {
      id: `cart-remove-${menu_id}-${variant || 'default'}`,
    });
  };

  const clearCart = () => {
    setItems([]);
    setNote('');
    try {
      localStorage.removeItem(STORAGE_KEY_ITEMS);
      localStorage.removeItem(STORAGE_KEY_NOTE);
    } catch {
      // ignore
    }
  };

  const totalQuantity = items.reduce((acc, cur) => acc + cur.quantity, 0);
  const signatureQuantity = items.reduce(
    (acc, cur) => acc + (cur.category === 'Signature Coffee' ? cur.quantity : 0),
    0
  );
  const estimatedTotal = items.reduce(
    (acc, cur) => acc + (cur.price + (cur.extra_price || 0)) * cur.quantity,
    0
  );

  // Amandemen v2: menu signature dihitung ganda untuk minimum order Himar Delivery.
  const effectiveTotal = items.reduce((acc, cur) => {
    const isSignature = cur.category === 'Signature Coffee';
    return acc + (cur.price + (cur.extra_price || 0)) * cur.quantity * (isSignature ? 2 : 1);
  }, 0);

  return (
    <CartContext.Provider
      value={{
        items,
        note,
        setNote,
        isOpen,
        setIsOpen,
        addToCart,
        updateQuantity,
        removeFromCart,
        clearCart,
        totalQuantity,
        signatureQuantity,
        estimatedTotal,
        effectiveTotal,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const context = useContext(CartContext);
  if (!context) {
    throw new Error('useCart must be used within a CartProvider');
  }
  return context;
}
