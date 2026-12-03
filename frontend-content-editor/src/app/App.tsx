import { BrowserRouter } from "react-router";
import { UIFeedbackProvider } from "../components/organisms/UIFeedbackProvider/UIFeedbackProvider";
import { UIThemeProvider } from "../components/organisms/UIThemeProvider/UIThemeProvider";
import { AppRoutes } from "./routes";

export function App() {
  return (
    <UIThemeProvider>
      <UIFeedbackProvider>
        <BrowserRouter>
          <AppRoutes />
        </BrowserRouter>
      </UIFeedbackProvider>
    </UIThemeProvider>
  );
}
