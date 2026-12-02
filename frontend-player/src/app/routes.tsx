import { Route, Routes } from "react-router";
import copy from "@quiz/data/copy.config.json";

// Placeholder until the join and question screens are built.
function HomePlaceholder() {
  return <h1>{copy.app.title}</h1>;
}

export function AppRoutes() {
  return (
    <Routes>
      <Route path="/" element={<HomePlaceholder />} />
    </Routes>
  );
}
