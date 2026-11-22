import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import AlphabetArcs from "./AlphabetArcs.jsx";

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <AlphabetArcs />
  </StrictMode>
);
