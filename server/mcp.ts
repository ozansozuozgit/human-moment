import {
  registerAppResource,
  registerAppTool,
  RESOURCE_MIME_TYPE,
} from "@modelcontextprotocol/ext-apps/server";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { createMcpExpressApp } from "@modelcontextprotocol/sdk/server/express.js";
import { StreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/streamableHttp.js";
import type { jsonSchemaValidator } from "@modelcontextprotocol/sdk/validation";
import type { Express, Request, Response } from "express";
import type { Server } from "node:http";
import { pathToFileURL } from "node:url";
import { z } from "zod";

import {
  medicalNotice,
  sources,
  stages,
  stageStartTimes,
  TOTAL_PLAYBACK_MS,
  visualizationNotice,
  type LayerId,
  type SneezeStage,
  type StageId,
} from "../src/content/sneeze.js";

export const MCP_SERVICE_NAME = "human-moment-sneeze-atlas";
export const MCP_SERVICE_VERSION = "1.0.0";
export const MCP_TOOL_NAME = "open_sneeze_atlas";
export const SNEEZE_ATLAS_WIDGET_URI =
  "ui://anatomy/sneeze-atlas-v1.html";

const stageIds = stages.map((stage) => stage.id) as [
  StageId,
  ...StageId[],
];

const focusIds = [
  "head",
  "brainstem",
  "thorax",
  "larynx",
  "airway",
  "body",
] as const satisfies readonly SneezeStage["focus"][];

const layerIds = [
  "surface",
  "respiratory",
  "larynx",
  "mouth",
  "ocular",
  "nervous",
  "pressure",
] as const satisfies readonly LayerId[];

const cameraPresets: Record<SneezeStage["focus"], string> = {
  head: "head-left-sagittal",
  brainstem: "brainstem-left-sagittal",
  thorax: "thorax-anterior-three-quarter",
  larynx: "larynx-left-sagittal",
  airway: "upper-airway-left-sagittal",
  body: "body-anterior-three-quarter",
};

const sourceById = new Map(sources.map((source) => [source.id, source]));

const SNEEZE_ATLAS_WIDGET_HTML = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <style>
      :root {
        color-scheme: dark;
        font-family: Inter, ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
        background: #071015;
        color: #f4f8f7;
      }
      * { box-sizing: border-box; }
      body { margin: 0; min-width: 0; background: transparent; }
      button { font: inherit; }
      .shell {
        position: relative;
        overflow: hidden;
        min-height: 320px;
        padding: 22px;
        border: 1px solid rgba(159, 230, 209, .19);
        border-radius: 24px;
        background:
          radial-gradient(circle at 82% 8%, rgba(61, 207, 171, .15), transparent 34%),
          linear-gradient(145deg, #0b181d 0%, #071015 68%);
        box-shadow: inset 0 1px rgba(255, 255, 255, .04);
      }
      .shell::after {
        content: "";
        position: absolute;
        inset: 0;
        pointer-events: none;
        background-image: linear-gradient(rgba(255,255,255,.018) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,.018) 1px, transparent 1px);
        background-size: 32px 32px;
        mask-image: linear-gradient(to bottom, rgba(0,0,0,.7), transparent 78%);
      }
      .content { position: relative; z-index: 1; }
      .loading { min-height: 276px; display: grid; place-items: center; color: #9bb2af; }
      .topline { display: flex; align-items: center; justify-content: space-between; gap: 12px; }
      .brand, .eyebrow, .label { text-transform: uppercase; letter-spacing: .14em; }
      .brand { color: #73e0c2; font-size: 11px; font-weight: 750; }
      .stage { color: #a8bab7; font-size: 11px; }
      h1 { max-width: 680px; margin: 18px 0 8px; font-size: clamp(24px, 5vw, 42px); line-height: 1.02; letter-spacing: -.04em; }
      .summary { max-width: 670px; margin: 0; color: #b8c8c5; font-size: 14px; line-height: 1.55; }
      .stats { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; margin-top: 20px; }
      .stat, .structure {
        padding: 13px 14px;
        border: 1px solid rgba(194, 229, 219, .11);
        border-radius: 14px;
        background: rgba(255, 255, 255, .025);
      }
      .label { display: block; margin-bottom: 6px; color: #7f9995; font-size: 9px; }
      .value { color: #eaf4f1; font-size: 13px; line-height: 1.35; }
      .layers { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 12px; }
      .pill { padding: 5px 8px; border-radius: 999px; background: rgba(115, 224, 194, .1); color: #a9ead8; font-size: 10px; }
      .structure { margin-top: 10px; }
      .structure strong { display: block; margin-bottom: 4px; font-size: 14px; }
      .structure p { margin: 0; color: #9fb2ae; font-size: 12px; line-height: 1.45; }
      .sources { margin: 14px 0 0; padding: 0; list-style: none; }
      .source {
        display: block;
        width: 100%;
        padding: 7px 0;
        border: 0;
        border-bottom: 1px solid rgba(194, 229, 219, .08);
        color: #9fb2ae;
        background: transparent;
        text-align: left;
        font-size: 11px;
        cursor: pointer;
      }
      .source:hover { color: #d9f8ef; }
      .actions { display: flex; align-items: center; gap: 12px; margin-top: 17px; }
      .primary {
        padding: 10px 14px;
        border: 0;
        border-radius: 999px;
        background: #73e0c2;
        color: #071310;
        font-weight: 750;
        cursor: pointer;
      }
      .note { color: #788f8b; font-size: 9px; line-height: 1.35; }
      [hidden] { display: none !important; }
      @media (max-width: 520px) {
        .shell { padding: 17px; border-radius: 18px; }
        .stats { grid-template-columns: 1fr; }
        .actions { align-items: flex-start; flex-direction: column; }
      }
    </style>
  </head>
  <body>
    <main class="shell" aria-live="polite">
      <div id="loading" class="loading">Loading evidence-linked anatomy…</div>
      <div id="atlas" class="content" hidden>
        <div class="topline">
          <span class="brand">Human / Moment</span>
          <span id="stage" class="stage"></span>
        </div>
        <h1 id="title"></h1>
        <p id="summary" class="summary"></p>
        <div class="stats">
          <div class="stat"><span class="label">Camera focus</span><span id="focus" class="value"></span></div>
          <div class="stat"><span class="label">Physiologic timing</span><span id="timing" class="value"></span></div>
        </div>
        <div id="layers" class="layers" aria-label="Visible anatomy layers"></div>
        <section class="structure">
          <span class="label">Primary structure</span>
          <strong id="structure-name"></strong>
          <p id="structure-role"></p>
        </section>
        <ul id="sources" class="sources" aria-label="Evidence sources"></ul>
        <div class="actions">
          <button id="open-atlas" class="primary" type="button">Open full 3D atlas</button>
          <span class="note">Educational visualization · not diagnosis or medical advice</span>
        </div>
      </div>
    </main>
    <script>
      (function () {
        var current = null;
        var loading = document.getElementById("loading");
        var atlas = document.getElementById("atlas");
        var setText = function (id, value) {
          document.getElementById(id).textContent = value == null ? "" : String(value);
        };
        var openExternal = function (href) {
          if (!href) return;
          if (window.openai && typeof window.openai.openExternal === "function") {
            window.openai.openExternal({ href: href });
            return;
          }
          window.open(href, "_blank", "noopener,noreferrer");
        };
        var render = function (toolResult) {
          var data = toolResult && toolResult.structuredContent ? toolResult.structuredContent : toolResult;
          if (!data || !data.stage) return;
          current = data;
          setText("stage", String(data.stage).toUpperCase());
          setText("title", data.title);
          setText("summary", data.summary);
          setText("focus", data.focus);
          setText("timing", data.timing && data.timing.physiologic);
          var structure = data.structures && data.structures[0];
          setText("structure-name", structure && structure.name);
          setText("structure-role", structure && structure.role);

          var layers = document.getElementById("layers");
          layers.replaceChildren();
          (data.visibleLayers || []).forEach(function (layer) {
            var pill = document.createElement("span");
            pill.className = "pill";
            pill.textContent = layer;
            layers.appendChild(pill);
          });

          var sources = document.getElementById("sources");
          sources.replaceChildren();
          (data.evidence || []).slice(0, 3).forEach(function (source) {
            var item = document.createElement("li");
            var button = document.createElement("button");
            button.className = "source";
            button.type = "button";
            button.textContent = "Evidence · " + source.title;
            button.addEventListener("click", function () { openExternal(source.url); });
            item.appendChild(button);
            sources.appendChild(item);
          });

          loading.hidden = true;
          atlas.hidden = false;
        };

        document.getElementById("open-atlas").addEventListener("click", function () {
          openExternal(current && (current.sceneUrl || current.publicAppUrl));
        });
        window.addEventListener("message", function (event) {
          if (event.source !== window.parent) return;
          var message = event.data;
          if (!message || message.jsonrpc !== "2.0") return;
          if (message.method === "ui/notifications/tool-result") render(message.params);
        }, { passive: true });
        if (window.openai && window.openai.toolOutput) render(window.openai.toolOutput);
      }());
    </script>
  </body>
</html>`;

export interface OpenSneezeAtlasInput {
  stage?: StageId;
  focus?: SneezeStage["focus"];
  layers?: LayerId[];
}

export interface McpServerOptions {
  publicAppUrl?: string;
  jsonSchemaValidator?: jsonSchemaValidator;
}

export interface McpHttpAppOptions extends McpServerOptions {
  host?: string;
  allowedHosts?: string[];
  logger?: Pick<Console, "error">;
}

export interface StartMcpServerOptions extends McpHttpAppOptions {
  port?: number;
}

function normalizePublicAppUrl(value: string | undefined) {
  const fallback = "https://ozansozuozgit.github.io/human-moment/";
  const candidate = value?.trim() || fallback;

  try {
    const url = new URL(candidate);
    if (url.protocol !== "http:" && url.protocol !== "https:") {
      return fallback;
    }
    return url.toString();
  } catch {
    return fallback;
  }
}

function uniqueLayers(layers: readonly LayerId[]) {
  return [...new Set(layers)];
}

function buildSceneUrl(
  baseUrl: string,
  stage: StageId,
  focus: SneezeStage["focus"],
  layers: readonly LayerId[],
) {
  const url = new URL(baseUrl);
  url.searchParams.set("stage", stage);
  url.searchParams.set("focus", focus);
  url.searchParams.set("layers", layers.join(","));
  return url.toString();
}

export function buildSneezeAtlasPayload(
  input: OpenSneezeAtlasInput = {},
  options: McpServerOptions = {},
) {
  const stage = stages.find((candidate) => candidate.id === input.stage) ?? stages[0];
  const focus = input.focus ?? stage.focus;
  const visibleLayers = uniqueLayers(input.layers ?? stage.defaultLayers);
  const publicAppUrl = normalizePublicAppUrl(options.publicAppUrl);
  const stageIndex = stages.findIndex((candidate) => candidate.id === stage.id);
  const evidence = stage.sourceIds.flatMap((sourceId) => {
    const source = sourceById.get(sourceId);
    return source
      ? [{ id: source.id, title: source.title, url: source.url }]
      : [];
  });

  return {
    experience: "Human / Moment",
    chapter: "The sneeze reflex",
    stage: stage.id,
    focus,
    visibleLayers,
    cameraPreset: cameraPresets[focus],
    title: stage.title,
    summary: stage.summary,
    timing: {
      physiologic: stage.physiologicTiming,
      presentationStartMs: stageStartTimes[stageIndex],
      presentationDurationMs: stage.playbackMs,
      presentationTotalMs: TOTAL_PLAYBACK_MS,
    },
    structures: [
      {
        name: stage.structure.name,
        system: stage.structure.system,
        role: stage.structure.role,
        confidence: stage.confidence,
      },
    ],
    evidence,
    evidenceNote: stage.evidenceNote,
    notices: [medicalNotice, visualizationNotice],
    publicAppUrl,
    sceneUrl: buildSceneUrl(publicAppUrl, stage.id, focus, visibleLayers),
  };
}

const evidenceOutputSchema = z.object({
  id: z.string(),
  title: z.string(),
  url: z.url(),
});

const payloadOutputSchema = {
  experience: z.string(),
  chapter: z.string(),
  stage: z.enum(stageIds),
  focus: z.enum(focusIds),
  visibleLayers: z.array(z.enum(layerIds)),
  cameraPreset: z.string(),
  title: z.string(),
  summary: z.string(),
  timing: z.object({
    physiologic: z.string(),
    presentationStartMs: z.number().int().nonnegative(),
    presentationDurationMs: z.number().int().positive(),
    presentationTotalMs: z.number().int().positive(),
  }),
  structures: z.array(
    z.object({
      name: z.string(),
      system: z.string(),
      role: z.string(),
      confidence: z.enum(["high", "moderate", "limited"]),
    }),
  ),
  evidence: z.array(evidenceOutputSchema),
  evidenceNote: z.string(),
  notices: z.array(z.string()),
  publicAppUrl: z.url(),
  sceneUrl: z.url(),
};

export function createSneezeAtlasServer(options: McpServerOptions = {}) {
  const server = new McpServer(
    {
      name: MCP_SERVICE_NAME,
      version: MCP_SERVICE_VERSION,
    },
    {
      instructions:
        "Human / Moment exposes one deterministic, read-only anatomy tool. Use open_sneeze_atlas for questions about the six stages of a sneeze. Treat returned evidence and caveats as canonical; do not invent medical claims or present the educational visualization as diagnosis.",
      ...(options.jsonSchemaValidator
        ? { jsonSchemaValidator: options.jsonSchemaValidator }
        : {}),
    },
  );

  const widgetMeta = {
    ui: {
      prefersBorder: false,
      csp: {
        connectDomains: [] as string[],
        resourceDomains: [] as string[],
      },
    },
    "openai/widgetDescription":
      "A compact evidence-linked scene card for the interactive 3D sneeze atlas.",
  };

  registerAppResource(
    server,
    "Sneeze anatomy atlas",
    SNEEZE_ATLAS_WIDGET_URI,
    {
      title: "Human / Moment sneeze atlas",
      description:
        "Renders the selected sneeze stage and links to the complete 3D anatomy experience.",
      _meta: widgetMeta,
    },
    async () => ({
      contents: [
        {
          uri: SNEEZE_ATLAS_WIDGET_URI,
          mimeType: RESOURCE_MIME_TYPE,
          text: SNEEZE_ATLAS_WIDGET_HTML,
          _meta: widgetMeta,
        },
      ],
    }),
  );

  registerAppTool(
    server,
    MCP_TOOL_NAME,
    {
      title: "Open the sneeze anatomy atlas",
      description:
        "Returns the canonical scene state, anatomy, timing, evidence, and citations for one of six medically sourced stages of a human sneeze.",
      inputSchema: {
        stage: z
          .enum(stageIds)
          .optional()
          .describe("Sneeze stage to open. Defaults to trigger."),
        focus: z
          .enum(focusIds)
          .optional()
          .describe("Optional camera-focus override; omit for the stage default."),
        layers: z
          .array(z.enum(layerIds))
          .min(1)
          .max(layerIds.length)
          .optional()
          .describe("Optional anatomy layers; omit for the evidence-led stage defaults."),
      },
      outputSchema: payloadOutputSchema,
      annotations: {
        readOnlyHint: true,
        openWorldHint: false,
        destructiveHint: false,
        idempotentHint: true,
      },
      _meta: {
        ui: {
          resourceUri: SNEEZE_ATLAS_WIDGET_URI,
          visibility: ["model", "app"],
        },
        "openai/outputTemplate": SNEEZE_ATLAS_WIDGET_URI,
        "openai/toolInvocation/invoking": "Loading anatomy…",
        "openai/toolInvocation/invoked": "Anatomy ready.",
      },
    },
    async (input) => {
      const structuredContent = buildSneezeAtlasPayload(input, options);
      return {
        structuredContent,
        content: [
          {
            type: "text" as const,
            text: `${structuredContent.title} ${structuredContent.summary} Physiologic timing: ${structuredContent.timing.physiologic}`,
          },
        ],
      };
    },
  );

  return server;
}

function methodNotAllowed(_request: Request, response: Response) {
  response
    .status(405)
    .type("application/json")
    .send({
      jsonrpc: "2.0",
      error: { code: -32000, message: "Method not allowed." },
      id: null,
    });
}

export function createMcpHttpApp(options: McpHttpAppOptions = {}): Express {
  const host = options.host ?? "127.0.0.1";
  const app = createMcpExpressApp({
    host,
    ...(options.allowedHosts ? { allowedHosts: options.allowedHosts } : {}),
  });
  const logger = options.logger ?? console;

  app.use("/mcp", (_request, response, next) => {
    response.setHeader("Access-Control-Allow-Origin", "*");
    response.setHeader("Access-Control-Expose-Headers", "mcp-session-id");
    next();
  });

  app.get("/healthz", (_request, response) => {
    response.setHeader("Cache-Control", "no-store");
    response.status(200).json({
      status: "ok",
      service: MCP_SERVICE_NAME,
      version: MCP_SERVICE_VERSION,
    });
  });

  app.options("/mcp", (_request, response) => {
    response.setHeader("Access-Control-Allow-Methods", "POST, GET, DELETE, OPTIONS");
    response.setHeader(
      "Access-Control-Allow-Headers",
      "content-type, accept, mcp-protocol-version, mcp-session-id, last-event-id",
    );
    response.status(204).end();
  });

  app.post("/mcp", async (request, response) => {
    const server = createSneezeAtlasServer(options);
    const transport = new StreamableHTTPServerTransport({
      sessionIdGenerator: undefined,
      enableJsonResponse: true,
    });

    try {
      await server.connect(transport);
      await transport.handleRequest(request, response, request.body);
    } catch (error) {
      logger.error("MCP request failed", error);
      if (!response.headersSent) {
        response.status(500).json({
          jsonrpc: "2.0",
          error: { code: -32603, message: "Internal server error" },
          id: null,
        });
      }
    } finally {
      await transport.close();
      await server.close();
    }
  });

  app.get("/mcp", methodNotAllowed);
  app.delete("/mcp", methodNotAllowed);

  return app;
}

function parsePort(value: string | undefined) {
  const parsed = Number(value);
  return Number.isInteger(parsed) && parsed > 0 && parsed <= 65_535 ? parsed : 8787;
}

function parseAllowedHosts(value: string | undefined) {
  const hosts = value
    ?.split(",")
    .map((host) => host.trim())
    .filter(Boolean);
  return hosts && hosts.length > 0 ? hosts : undefined;
}

export function startMcpServer(options: StartMcpServerOptions = {}): Server {
  const host = options.host ?? process.env.MCP_HOST ?? "127.0.0.1";
  const port = options.port ?? parsePort(process.env.PORT);
  const allowedHosts =
    options.allowedHosts ?? parseAllowedHosts(process.env.ALLOWED_HOSTS);
  const publicAppUrl = options.publicAppUrl ?? process.env.PUBLIC_APP_URL;
  const app = createMcpHttpApp({
    ...options,
    host,
    ...(allowedHosts ? { allowedHosts } : {}),
    publicAppUrl,
  });

  return app.listen(port, host, () => {
    console.log(`Human / Moment MCP listening on http://${host}:${port}/mcp`);
  });
}

const isMainModule =
  typeof process.argv[1] === "string" &&
  import.meta.url === pathToFileURL(process.argv[1]).href;

if (isMainModule) {
  const httpServer = startMcpServer();
  const shutdown = () => {
    httpServer.close((error) => {
      if (error) {
        console.error("Failed to close MCP server", error);
        process.exitCode = 1;
      }
    });
  };

  process.once("SIGINT", shutdown);
  process.once("SIGTERM", shutdown);
}
