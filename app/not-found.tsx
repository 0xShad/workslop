import type { Metadata } from "next";
import { NotFoundView } from "@/components/ui/not-found-view";

export const metadata: Metadata = {
  title: "404 · Page not found · workslop",
  description:
    "The page or endpoint you requested could not be found on workslop.",
};

export default function NotFound() {
  return <NotFoundView />;
}
