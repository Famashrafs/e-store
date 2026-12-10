import Hero from "../components/Hero";
import PromoBanner from "../components/PromoBanner";
import StoreSection from "../components/StoreSection";
import BrandStrip from "../components/BrandStrip";
import { useProducts } from "../hooks/useProducts";

function HomePage() {
  const { products, loading, error } = useProducts();

  return (
    <>
      <Hero />
      <PromoBanner />
      <StoreSection products={products} loading={loading} error={error} />
      <BrandStrip products={products} />
    </>
  );
}

export default HomePage;
