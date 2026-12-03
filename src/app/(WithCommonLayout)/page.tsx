import About from "@/components/Homepages/About";
import ExpertiseSection from "@/components/Homepages/ExpertSection";
import Facts from "@/components/Homepages/Facts";
import Hero from "@/components/Homepages/Hero";
import Process from "@/components/Homepages/Process";
import Products from "@/components/Homepages/Products";
import Quote from "@/components/Homepages/Quote";
import Why from "@/components/Homepages/Why";
import WhyChooseCotex from "@/components/Homepages/WhyChooseCotex";

// Every section reads its text from Dashboard → Website and can be switched off there.
export default function HomePage() {
  return (
    <>
      <Hero />
      <Facts />
      <About />
      <Products />
      <ExpertiseSection />
      <Why />
      <WhyChooseCotex />
      <Process />
      <Quote />
    </>
  );
}
