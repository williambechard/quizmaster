// GET /question-sets: the sets a host can pick when creating a room. Read-only. Answers are
// never included (design/12_content_pipeline.md).
import { Router } from "express";
import type { AppConfig } from "../../../config/loadConfig";

export function createQuestionSetsRouter(config: AppConfig): Router {
  const router = Router();

  router.get("/question-sets", (_req, res) => {
    const sets = Object.entries(config.questionSets).map(([id, set]) => ({
      id,
      title: set.title,
      questionCount: set.questions.length,
    }));
    res.set("Cache-Control", "no-store");
    res.json(sets);
  });

  return router;
}
