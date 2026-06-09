import { Router, type IRouter } from "express";

const router: IRouter = Router();

router.get("/images/search", async (req, res): Promise<void> => {
  const q = req.query.q as string | undefined;
  if (!q?.trim()) {
    res.status(400).json({ error: "Query parameter 'q' is required." });
    return;
  }

  const apiKey = process.env.BRAVE_API_KEY;
  if (!apiKey) {
    res.status(501).json({ error: "Image search is not configured. Set BRAVE_API_KEY." });
    return;
  }

  try {
    const url = `https://api.search.brave.com/res/v1/images/search?q=${encodeURIComponent(q)}&count=20&safesearch=moderate`;
    const response = await fetch(url, {
      headers: {
        "Accept": "application/json",
        "Accept-Encoding": "gzip",
        "X-Subscription-Token": apiKey,
      },
    });

    if (!response.ok) {
      res.status(502).json({ error: "Image search provider returned an error." });
      return;
    }

    const data = await response.json() as {
      results?: Array<{
        title?: string;
        url?: string;
        thumbnail?: { src?: string; width?: number; height?: number };
        properties?: { url?: string; width?: number; height?: number };
      }>;
    };

    const results = (data.results ?? []).map((r) => ({
      title: r.title ?? "",
      url: r.properties?.url ?? r.url ?? "",
      thumbnailUrl: r.thumbnail?.src ?? r.properties?.url ?? "",
      width: r.properties?.width ?? r.thumbnail?.width,
      height: r.properties?.height ?? r.thumbnail?.height,
    })).filter((r) => r.url);

    res.json({ results });
  } catch {
    res.status(502).json({ error: "Failed to reach image search provider." });
  }
});

export default router;
