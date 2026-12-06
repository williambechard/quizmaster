import { BrowserRouter } from "react-router";
import { AppRoutes } from "./routes";
import { UISoundToggle } from "../components/molecules/UISoundToggle/UISoundToggle";

export function App() {
  return (
    <BrowserRouter>
      <AppRoutes />
      <UISoundToggle />
    </BrowserRouter>
  );
}
