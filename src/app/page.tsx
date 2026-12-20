import { Day } from "@/components/Day";
import { Footer } from "@/components/Footer";
import { Header } from "@/components/Header";
import { Hero } from "@/components/Hero";
import { Places } from "@/components/Places";
import { Plan } from "@/components/Plan";
import { PromiseLine } from "@/components/Promise";
import { Stay } from "@/components/Stay";

export default function Page() {
  return (<><Header /><main><Hero /><Day /><Stay /><Places /><PromiseLine /><Plan /></main><Footer /></>);
}
