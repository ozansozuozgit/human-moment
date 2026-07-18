// @vitest-environment node

import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";
import { afterEach, describe, expect, it } from "vitest";

import {
  buildSneezeAtlasPayload,
  createMcpHttpApp,
  createSneezeAtlasServer,
  MCP_TOOL_NAME,
  SNEEZE_ATLAS_WIDGET_URI,
} from "./mcp.js";

const closeCallbacks: Array<() => Promise<void>> = [];

afterEach(async () => {
  await Promise.all(closeCallbacks.splice(0).map((close) => close()));
});

describe("open_sneeze_atlas contract", () => {
  it("returns canonical stage defaults without calling an external service", () => {
    const payload = buildSneezeAtlasPayload();

    expect(payload.stage).toBe("trigger");
    expect(payload.focus).toBe("head");
    expect(payload.visibleLayers).toEqual(["surface", "nervous"]);
    expect(payload.timing.presentationTotalMs).toBe(72_000);
    expect(payload.evidence[0]?.url).toMatch(/^https:\/\//);
  });

  it("applies validated scene overrides and removes duplicate layers", () => {
    const payload = buildSneezeAtlasPayload({
      stage: "compression",
      focus: "airway",
      layers: ["ocular", "larynx", "ocular"],
    });

    expect(payload).toMatchObject({
      stage: "compression",
      focus: "airway",
      cameraPreset: "upper-airway-left-sagittal",
      visibleLayers: ["ocular", "larynx"],
    });
    expect(payload.evidence.map((source) => source.id)).toEqual([
      "unno1989",
      "collewijn1985",
    ]);
    expect(payload.evidenceNote).toContain("glottis");
  });

  it("advertises one idempotent, read-only tool and returns structured content", async () => {
    const server = createSneezeAtlasServer({
      publicAppUrl: "https://example.com/human-moment/",
    });
    const client = new Client({ name: "contract-test", version: "1.0.0" });
    const [clientTransport, serverTransport] = InMemoryTransport.createLinkedPair();

    await server.connect(serverTransport);
    await client.connect(clientTransport);
    closeCallbacks.push(async () => {
      await client.close();
      await server.close();
    });

    const toolList = await client.listTools();
    expect(toolList.tools).toHaveLength(1);
    expect(toolList.tools[0]).toMatchObject({
      name: MCP_TOOL_NAME,
      annotations: {
        readOnlyHint: true,
        openWorldHint: false,
        destructiveHint: false,
        idempotentHint: true,
      },
      _meta: {
        ui: { resourceUri: SNEEZE_ATLAS_WIDGET_URI },
        "openai/outputTemplate": SNEEZE_ATLAS_WIDGET_URI,
      },
    });

    const resourceList = await client.listResources();
    expect(resourceList.resources).toContainEqual(
      expect.objectContaining({
        uri: SNEEZE_ATLAS_WIDGET_URI,
        mimeType: "text/html;profile=mcp-app",
      }),
    );
    const widget = await client.readResource({ uri: SNEEZE_ATLAS_WIDGET_URI });
    const widgetContent = widget.contents[0];
    expect(widgetContent).toMatchObject({
      uri: SNEEZE_ATLAS_WIDGET_URI,
      mimeType: "text/html;profile=mcp-app",
    });
    expect("text" in widgetContent ? widgetContent.text : "").toContain(
      "Open full 3D atlas",
    );
    expect("text" in widgetContent ? widgetContent.text : "").not.toContain(
      "<iframe",
    );

    const result = await client.callTool({
      name: MCP_TOOL_NAME,
      arguments: { stage: "release", layers: ["respiratory", "pressure"] },
    });
    const structuredContent = result.structuredContent as Record<string, unknown>;
    expect(structuredContent.stage).toBe("release");
    expect(structuredContent.visibleLayers).toEqual(["respiratory", "pressure"]);
    expect(structuredContent.publicAppUrl).toBe(
      "https://example.com/human-moment/",
    );
    expect(structuredContent.sceneUrl).toBe(
      "https://example.com/human-moment/?stage=release&focus=airway&layers=respiratory%2Cpressure",
    );
    expect(result.isError).not.toBe(true);

    const emptyLayersResult = await client.callTool({
      name: MCP_TOOL_NAME,
      arguments: { stage: "release", layers: [] },
    });
    expect(emptyLayersResult.isError).toBe(true);
  });

  it("preserves an explicit focus override in the public scene deep link", () => {
    const payload = buildSneezeAtlasPayload(
      { stage: "compression", focus: "airway" },
      { publicAppUrl: "https://example.com/human-moment/" },
    );

    expect(payload.sceneUrl).toBe(
      "https://example.com/human-moment/?stage=compression&focus=airway&layers=surface%2Crespiratory%2Clarynx%2Cocular%2Cpressure",
    );
  });
});

describe("MCP HTTP surface", () => {
  it("serves health and a stateless Streamable HTTP initialize response", async () => {
    const app = createMcpHttpApp({
      host: "127.0.0.1",
      allowedHosts: ["127.0.0.1", "localhost"],
      logger: { error: () => undefined },
    });
    const httpServer = app.listen(0, "127.0.0.1");
    await new Promise<void>((resolve) => httpServer.once("listening", resolve));
    closeCallbacks.push(
      () =>
        new Promise<void>((resolve, reject) => {
          httpServer.close((error) => (error ? reject(error) : resolve()));
        }),
    );

    const address = httpServer.address();
    if (!address || typeof address === "string") {
      throw new Error("Expected a TCP test server");
    }
    const origin = `http://127.0.0.1:${address.port}`;

    const health = await fetch(`${origin}/healthz`);
    expect(health.status).toBe(200);
    await expect(health.json()).resolves.toMatchObject({
      status: "ok",
      service: "human-moment-sneeze-atlas",
    });

    const initialize = await fetch(`${origin}/mcp`, {
      method: "POST",
      headers: {
        accept: "application/json, text/event-stream",
        "content-type": "application/json",
      },
      body: JSON.stringify({
        jsonrpc: "2.0",
        id: 1,
        method: "initialize",
        params: {
          protocolVersion: "2025-06-18",
          capabilities: {},
          clientInfo: { name: "http-contract-test", version: "1.0.0" },
        },
      }),
    });

    expect(initialize.status).toBe(200);
    expect(initialize.headers.get("mcp-session-id")).toBeNull();
    await expect(initialize.json()).resolves.toMatchObject({
      jsonrpc: "2.0",
      id: 1,
      result: {
        serverInfo: { name: "human-moment-sneeze-atlas" },
      },
    });

    const unsupported = await fetch(`${origin}/mcp`);
    expect(unsupported.status).toBe(405);
  });
});
