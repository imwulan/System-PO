import { Suspense } from "react";
import { PoApp } from "@/components/PoApp";
import { Memuat } from "@/components/States";

export default function Home() {
  return (
    <Suspense fallback={<Memuat />}>
      <PoApp />
    </Suspense>
  );
}
