import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { PrivyProvider } from "@privy-io/react-auth";
import App from "./App.jsx";

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <PrivyProvider
      appId="cmndhjfzr00340bjrmv1ml5uc"
      config={{
        loginMethods: ["google", "email"],
        appearance: {
          theme: "dark",
        },
      }}
    >
      <App />
    </PrivyProvider>
  </StrictMode>
);