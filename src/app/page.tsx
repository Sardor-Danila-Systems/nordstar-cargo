import { Nav } from "@/components/site/Nav";
import { Hero } from "@/components/sections/Hero";
import { Intro } from "@/components/sections/Intro";
import { Services } from "@/components/sections/Services";
import { Equipment } from "@/components/sections/Equipment";
import { Why } from "@/components/sections/Why";
import { Quote } from "@/components/sections/Quote";
import { Finale } from "@/components/sections/Finale";
import { Footer } from "@/components/sections/Footer";

export default function Home() {
  return (
    <>
      <Nav />
      <main>
        <Hero />
        <Intro />
        <Services />
        <Equipment />
        <Why />
        <Quote />
        <Finale />
      </main>
      <Footer />
    </>
  );
}
