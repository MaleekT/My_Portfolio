import { Contact } from "@/components/contact/Contact";
import { Entrance } from "@/components/entrance/Entrance";
import { Footer } from "@/components/footer/Footer";
import { Header } from "@/components/header/Header";
import { Hero } from "@/components/hero/Hero";
import { Process } from "@/components/process/Process";
import { Think } from "@/components/think/Think";
import { Tools } from "@/components/tools/Tools";
import { SelectedWork } from "@/components/work/SelectedWork";

export default function Home() {
  return (
    <Entrance>
      <Header />
      <main>
        <Hero />
        <SelectedWork />
        <Tools />
        <Process />
        <Think />
        <Contact />
      </main>
      <Footer />
    </Entrance>
  );
}
