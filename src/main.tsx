import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { RouterProvider } from "@tanstack/react-router";
import { QueryClientProvider } from "@tanstack/react-query";
import { QueryClient } from "@tanstack/react-query";
import { getRouter } from "./router";
import { initStorage } from "./lib/storage";
import "./styles.css";

initStorage();

const queryClient = new QueryClient();
const router = getRouter();

const el = document.getElementById("root");
if (!el) throw new Error("No #root element");

createRoot(el).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
    </QueryClientProvider>
  </StrictMode>,
);
