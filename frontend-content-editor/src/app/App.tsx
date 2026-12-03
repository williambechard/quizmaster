import { BrowserRouter } from "react-router";
import { UIThemeProvider } from "../components/organisms/UIThemeProvider/UIThemeProvider";
import { AppRoutes } from "./routes";

export function App() {
  return (
    <UIThemeProvider>
      <BrowserRouter>
        <AppRoutes />
      </BrowserRouter>
    </UIThemeProvider>
  );
}
