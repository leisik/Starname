import type { Metadata } from "next";
import Trainer from "@/components/Trainer";

export const metadata: Metadata = {
  title: "Training",
  alternates: { canonical: "/train" },
};

export default function TrainPage() {
  return (
    <main className="flex min-h-0 flex-1 flex-col">
      <Trainer />
    </main>
  );
}
