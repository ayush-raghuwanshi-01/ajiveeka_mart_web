import React, { lazy, Suspense } from "react";
import HeroSection from "../components/HeroSection";
import CategorySection from "../components/CategorySection";
import LazySection from "../components/LazySection";

// Lazy load heavy below-fold components
const TrendingProducts = lazy(() => import("../components/TrendingProducts"));
const LocationProducts = lazy(() => import("../components/LocationProducts"));
const NewsAndFaq = lazy(() => import("../components/NewsAndFaq"));

function Home() {
  return (
    <>
      <HeroSection />
      <CategorySection />
      <LazySection height="400px">
        <Suspense fallback={<div className="text-center py-5">Loading...</div>}>
          <TrendingProducts />
        </Suspense>
      </LazySection>
      <LazySection height="600px">
        <Suspense fallback={<div className="text-center py-5">Loading...</div>}>
          <LocationProducts />
        </Suspense>
      </LazySection>
      <LazySection height="300px">
        <Suspense fallback={<div className="text-center py-5">Loading...</div>}>
          <NewsAndFaq />
        </Suspense>
      </LazySection>
    </>
  );
}

export default Home;
