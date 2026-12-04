import React from "react";
import Link from "next/link";

interface Product {
  id: string;
  name: string;
  category: string;
  price: number;
  originalPrice?: number;
  image: string;
  description: string;
  tags: string[];
  inStock: boolean;
}

const PRODUCTS: Product[] = [
  {
    id: "1",
    name: "Minimalist Wireless Headphones",
    category: "Electronics",
    price: 249,
    originalPrice: 299,
    image: "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=400&h=400&fit=crop",
    description: "Premium noise-cancelling headphones with 30-hour battery life and exceptional sound clarity.",
    tags: ["Bestseller", "Wireless"],
    inStock: true,
  },
  {
    id: "2",
    name: "Organic Cotton T-Shirt",
    category: "Apparel",
    price: 48,
    image: "https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?w=400&h=400&fit=crop",
    description: "Sustainably sourced organic cotton tee. Pre-washed for softness, relaxed fit.",
    tags: ["Sustainable"],
    inStock: true,
  },
  {
    id: "3",
    name: "Ceramic Coffee Dripper Set",
    category: "Home & Kitchen",
    price: 65,
    originalPrice: 79,
    image: "https://images.unsplash.com/photo-1517668808822-9ebb02f2a0e6?w=400&h=400&fit=crop",
    description: "Handcrafted ceramic dripper with glass carafe. Includes 100 unbleached filters.",
    tags: ["Handcrafted"],
    inStock: true,
  },
  {
    id: "4",
    name: "Leather Minimalist Wallet",
    category: "Accessories",
    price: 89,
    image: "https://images.unsplash.com/photo-1627123424574-724758594e93?w=400&h=400&fit=crop",
    description: "Full-grain leather wallet with RFID protection. Holds 8 cards + cash, ages beautifully.",
    tags: ["Premium"],
    inStock: true,
  },
  {
    id: "5",
    name: "Stainless Steel Water Bottle",
    category: "Home & Kitchen",
    price: 42,
    image: "https://images.unsplash.com/photo-1602143407151-7111542de6e8?w=400&h=400&fit=crop",
    description: "Double-wall vacuum insulated. Keeps drinks cold 24h, hot 12h. BPA-free.",
    tags: ["Eco-Friendly"],
    inStock: true,
  },
  {
    id: "6",
    name: "Mechanical Keyboard (TKL)",
    category: "Electronics",
    price: 179,
    originalPrice: 219,
    image: "https://images.unsplash.com/photo-1511467687858-23d96c32e4ae?w=400&h=400&fit=crop",
    description: "Hot-swappable switches, PBT keycaps, per-key RGB. Compact tenkeyless layout.",
    tags: ["Customizable"],
    inStock: true,
  },
  {
    id: "7",
    name: "Wool Blend Beanie",
    category: "Apparel",
    price: 38,
    image: "https://images.unsplash.com/photo-1576871337632-b9aef4c17ab9?w=400&h=400&fit=crop",
    description: "Merino wool blend, breathable and temperature-regulating. One size fits most.",
    tags: ["Seasonal"],
    inStock: false,
  },
  {
    id: "8",
    name: "Bamboo Cutting Board Set",
    category: "Home & Kitchen",
    price: 54,
    image: "https://images.unsplash.com/photo-1556909114-f6e7ad7d3136?w=400&h=400&fit=crop",
    description: "3-piece set: large, medium, small. Antimicrobial, knife-friendly, juice grooves.",
    tags: ["Kitchen Essential"],
    inStock: true,
  },
];

const CATEGORIES = [
  "All",
  "Electronics",
  "Apparel",
  "Home & Kitchen",
  "Accessories",
];

export default function Storefront() {
  const [category, setCategory] = React.useState("All");
  const [cartOpen, setCartOpen] = React.useState(false);
  const [cart, setCart] = React.useState<{ product: Product; qty: number }[]>([]);
  const [addedToast, setAddedToast] = React.useState<string | null>(null);

  const filtered = PRODUCTS.filter(
    (p) => category === "All" || p.category === category
  );

  const addToCart = (product: Product) => {
    if (!product.inStock) return;
    setCart((prev) => {
      const existing = prev.find((item) => item.product.id === product.id);
      if (existing) {
        return prev.map((item) =>
          item.product.id === product.id
            ? { ...item, qty: item.qty + 1 }
            : item
        );
      }
      return [...prev, { product, qty: 1 }];
    });
    setAddedToast(product.name);
    setTimeout(() => setAddedToast(null), 2000);
    setCartOpen(true);
  };

  const removeFromCart = (productId: string) => {
    setCart((prev) => prev.filter((item) => item.product.id !== productId));
  };

  const updateQty = (productId: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((item) =>
          item.product.id === productId
            ? { ...item, qty: Math.max(1, item.qty + delta) }
            : item
        )
        .filter((item) => item.qty > 0)
    );
  };

  const cartTotal = cart.reduce(
    (sum, item) => sum + item.product.price * item.qty,
    0
  );
  const cartCount = cart.reduce((sum, item) => sum + item.qty, 0);

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white border-b border-gray-100 sticky top-0 z-40">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <Link href="/" className="text-2xl font-bold text-gray-900 tracking-tight">
              Shoply
            </Link>

            <nav className="hidden md:flex items-center gap-6">
              {CATEGORIES.map((cat) => (
                <button
                  key={cat}
                  onClick={() => setCategory(cat)}
                  className={`text-sm font-medium transition ${
                    category === cat
                      ? "text-indigo-600"
                      : "text-gray-600 hover:text-gray-900"
                  }`}
                >
                  {cat}
                </button>
              ))}
            </nav>

            <div className="flex items-center gap-4">
              <button
                onClick={() => setCartOpen(true)}
                className="relative p-2 text-gray-600 hover:text-gray-900 rounded-lg hover:bg-gray-100 transition"
              >
                <svg
                  className="w-6 h-6"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                  aria-hidden="true"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M16 11V7a2 2 0 00-2-2H5a2 2 0 00-2 2v7m11 0H5a2 2 0 00-2 2v7a2 2 0 002 2h14a2 2 0 002-2v-7a2 2 0 00-2-2zm-6 0a2 2 0 11-4 0 2 2 0 014 0z"
                  />
                </svg>
                {cartCount > 0 && (
                  <span className="absolute -top-1 -right-1 w-5 h-5 bg-indigo-600 text-white text-xs font-bold rounded-full flex items-center justify-center">
                    {cartCount > 9 ? "9+" : cartCount}
                  </span>
                )}
              </button>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="md:hidden mb-6 overflow-x-auto pb-2">
          <nav className="flex gap-2" role="tablist">
            {CATEGORIES.map((cat) => (
              <button
                key={cat}
                onClick={() => setCategory(cat)}
                className={`whitespace-nowrap px-4 py-2 rounded-full text-sm font-medium transition ${
                  category === cat
                    ? "bg-indigo-600 text-white"
                    : "bg-white text-gray-600 hover:bg-gray-100 border border-gray-200"
                }`}
                role="tab"
                aria-selected={category === cat}
              >
                {cat}
              </button>
            ))}
          </nav>
        </div>

        <div className="mb-6 flex items-center justify-between">
          <h1 className="text-3xl font-bold text-gray-900">
            {category === "All" ? "All Products" : category}
          </h1>
          <p className="text-gray-500">
            {filtered.length} product{filtered.length !== 1 ? "s" : ""} found
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {filtered.map((product) => (
            <article
              key={product.id}
              className="bg-white rounded-xl border border-gray-100 overflow-hidden animate-fade-in hover:shadow-lg transition-shadow duration-300"
            >
              <div className="relative aspect-square bg-gray-100 overflow-hidden">
                <img
                  src={product.image}
                  alt={product.name}
                  className="w-full h-full object-cover hover:scale-105 transition-transform duration-300"
                  loading="lazy"
                />
                {!product.inStock && (
                  <div className="absolute inset-0 bg-black/50 flex items-center justify-center">
                    <span className="px-4 py-2 bg-red-600 text-white text-sm font-semibold rounded-lg">
                      Out of Stock
                    </span>
                  </div>
                )}
                {(product.originalPrice && product.originalPrice > product.price) && (
                  <span className="absolute top-3 left-3 px-2 py-1 bg-red-500 text-white text-xs font-semibold rounded">
                    Save {Math.round(
                      ((product.originalPrice - product.price) / product.originalPrice) * 100
                    )}%
                  </span>
                )}
              </div>

              <div className="p-4 space-y-2">
                <p className="text-xs font-medium text-indigo-600 uppercase tracking-wider">
                  {product.category}
                </p>
                <h3 className="text-lg font-semibold text-gray-900 line-clamp-1">
                  {product.name}
                </h3>
                <div className="flex items-baseline gap-2">
                  <span className="text-xl font-bold text-gray-900">
                    ${product.price}
                  </span>
                  {product.originalPrice && product.originalPrice > product.price && (
                    <span className="text-sm text-gray-400 line-through">
                      ${product.originalPrice}
                    </span>
                  )}
                </div>
                <p className="text-sm text-gray-600 line-clamp-2">
                  {product.description}
                </p>
                <div className="flex flex-wrap gap-1 pt-2">
                  {product.tags.map((tag) => (
                    <span
                      key={tag}
                      className="px-2 py-0.5 rounded text-xs font-medium bg-gray-100 text-gray-700"
                    >
                      {tag}
                    </span>
                  ))}
                </div>
                <button
                  onClick={() => addToCart(product)}
                  disabled={!product.inStock}
                  className={`w-full mt-3 px-4 py-2.5 rounded-lg text-sm font-semibold transition disabled:opacity-50 disabled:cursor-not-allowed ${
                    product.inStock
                      ? "bg-indigo-600 text-white hover:bg-indigo-700"
                      : "bg-gray-200 text-gray-500"
                  }`}
                >
                  {product.inStock ? "Add to Cart" : "Out of Stock"}
                </button>
              </div>
            </article>
          ))}
        </div>

        {filtered.length === 0 && (
          <div className="text-center py-12">
            <p className="text-gray-500">No products in this category.</p>
          </div>
        )}

        {cartOpen && (
          <div
            className="fixed inset-0 z-50 flex items-end md:items-center justify-end"
            role="dialog"
            aria-modal="true"
            aria-label="Shopping cart"
          >
            <div
              className="absolute inset-0 bg-black/30"
              onClick={() => setCartOpen(false)}
              aria-hidden="true"
            />
            <aside
              className="w-full md:w-96 bg-white animate-slide-in shadow-xl flex flex-col max-h-screen"
            >
              <div className="flex items-center justify-between p-4 border-b border-gray-100">
                <h2 className="text-lg font-bold text-gray-900">Your Cart ({cartCount})</h2>
                <button
                  onClick={() => setCartOpen(false)}
                  className="p-1 text-gray-500 hover:text-gray-900 rounded-lg hover:bg-gray-100 transition"
                  aria-label="Close cart"
                >
                  <svg
                    className="w-6 h-6"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                    aria-hidden="true"
                  >
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>

              <div className="flex-1 overflow-y-auto p-4 space-y-4">
                {cart.length === 0 ? (
                  <div className="text-center py-12">
                    <p className="text-gray-500">Your cart is empty.</p>
                  </div>
                ) : (
                  cart.map((item) => (
                    <div
                      key={item.product.id}
                      className="flex gap-3 p-3 bg-gray-50 rounded-lg"
                    >
                    <img
                      src={item.product.image}
                      alt={item.product.name}
                      className="w-16 h-16 object-cover rounded"
                    />
                    <div className="flex-1 min-w-0">
                      <h4 className="font-medium text-gray-900 truncate">
                        {item.product.name}
                      </h4>
                      <p className="text-sm text-gray-500">${item.product.price}</p>
                      <div className="flex items-center gap-2 mt-2">
                        <button
                          onClick={() => updateQty(item.product.id, -1)}
                          className="w-8 h-8 rounded border border-gray-300 flex items-center justify-center hover:bg-white transition"
                        >
                          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 12H4" />
                          </svg>
                        </button>
                        <span className="w-8 text-center font-medium">{item.qty}</span>
                        <button
                          onClick={() => updateQty(item.product.id, 1)}
                          className="w-8 h-8 rounded border border-gray-300 flex items-center justify-center hover:bg-white transition"
                        >
                          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                          </svg>
                        </button>
                        <button
                          onClick={() => removeFromCart(item.product.id)}
                          className="ml-auto text-red-500 text-sm font-medium hover:text-red-700"
                        >
                          Remove
                        </button>
                      </div>
                    </div>
                  </div>
                  ))
                )}

                {cart.length > 0 && (
                  <div className="p-4 border-t border-gray-100 bg-gray-50 rounded-b-xl space-y-3">
                    <div className="flex justify-between text-sm">
                      <span className="text-gray-600">Subtotal</span>
                      <span className="font-medium text-gray-900">${cartTotal}</span>
                    </div>
                    <div className="flex justify-between text-sm">
                    <span className="text-gray-600">Shipping</span>
                    <span className="font-medium text-gray-900">
                      {cartTotal >= 100 ? "Free" : "$9.99"}
                    </span>
                  </div>
                  <div className="flex justify-between text-lg font-bold pt-2 border-t border-gray-200">
                    <span>Total</span>
                    <span>
                      ${cartTotal >= 100 ? cartTotal : cartTotal + 9.99}
                    </span>
                  </div>
                  <button className="w-full px-4 py-3 bg-indigo-600 text-white font-semibold rounded-lg hover:bg-indigo-700 transition">
                    Proceed to Checkout
                  </button>
                  <p className="text-center text-xs text-gray-500">
                    Secure checkout powered by Stripe
                  </p>
                </div>
              )}
            </div>
          </aside>
        </div>
      )}
      </main>

      {addedToast && (
        <div
          className="fixed bottom-6 right-6 z-50 bg-indigo-600 text-white px-4 py-3 rounded-lg shadow-lg flex items-center gap-2 animate-fade-in"
          role="alert"
        >
          <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
            <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
          </svg>
          <span className="font-medium">{addedToast} added to cart</span>
        </div>
      )}
    </div>
  );
}