import { notFound } from "next/navigation";
import RepSimulator from "./rep-simulator";

export default function DebugPage() {
  if (process.env.NODE_ENV !== "development") notFound();
  return <RepSimulator />;
}
