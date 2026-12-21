import { lazy, Suspense } from "react";
import { BrowserRouter, Routes, Route, useLocation } from "react-router-dom";
import "./App.css";

import Header from "./components/Header";
import WebLoader from "./components/WebLoader";
import ScrollToTop from "./components/ScrollToTop";
const Home = lazy(() => import("./pages/Home"));
import Footer from "./components/Footer";
const About = lazy(() => import("./pages/About"));
const ShopNot = lazy(() => import("./pages/ShopNot"));
const ProductDetails = lazy(() => import("./pages/ProductDetails"));
const Shop = lazy(() => import("./pages/Shop"));
const Categories = lazy(() => import("./pages/Categories"));
const Contact = lazy(() => import("./pages/Contact"));



const AdminPanel = lazy(() => import("./pages/AdminPanel"));

// The admin panel has its own layout, so the shop header and footer are hidden there.
function ShopChrome({ children }) {
  const { pathname } = useLocation();
  return pathname.startsWith("/admin") ? null : children;
}

function App() {
  return (
    <BrowserRouter>
      <ScrollToTop />
      <ShopChrome><Header /></ShopChrome>

      <Suspense fallback={<WebLoader />}>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/about" element={<About />} />
        <Route path="/products/:id" element={<ProductDetails />} />
        <Route path="/shop" element={<Shop />} />
        <Route path="/categories" element={<Categories />} />
        <Route path="*" element={<ShopNot />} />
        <Route path="/contact" element={<Contact />} />
        <Route path="/admin" element={<AdminPanel />} />



      </Routes>
      </Suspense>

      <ShopChrome><Footer /></ShopChrome>
    </BrowserRouter>
  );
}

export default App;
