/* global Response, Headers, FormData, Blob, ReadableStream, TextEncoder, AbortController */
import assert from "node:assert/strict";
import test from "node:test";
import { createApiClient } from "../src/index.ts";

test("stream posts multipart data through the same-origin workspace proxy and returns the final analysis", async () => {
  let captured;
  const encoder = new TextEncoder();
  const frames = [
    "event: stage",
    'data: {"stage":"extract","status":"started"}',
    "",
    "event: result",
    'data: {"status":"success","scores":[]}',
    "",
    "",
  ].join("\n");
  const body = new ReadableStream({
    start(controller) {
      controller.enqueue(encoder.encode(frames.slice(0, 24)));
      controller.enqueue(encoder.encode(frames.slice(24)));
      controller.close();
    },
  });
  const client = createApiClient("/api/workspace/apps/quotesense", {
    fetcher: async (url, init) => {
      captured = { url, init };
      return new Response(body, { status: 200, headers: { "Content-Type": "text/event-stream" } });
    },
  });
  const form = new FormData();
  form.append("files", new Blob(["synthetic"]), "synthetic.txt");
  const received = [];
  const result = await client.stream("/api/v1/analyses/stream", form, (event) => received.push(event));

  assert.equal(captured.url, "/api/workspace/apps/quotesense/api/v1/analyses/stream");
  assert.equal(captured.init.credentials, "include");
  assert.equal(captured.init.cache, "no-store");
  assert.equal(new Headers(captured.init.headers).get("accept"), "text/event-stream");
  assert.equal(new Headers(captured.init.headers).has("authorization"), false);
  assert.equal(new Headers(captured.init.headers).has("x-llm-gateway-token"), false);
  assert.equal(new Headers(captured.init.headers).has("content-type"), false);
  assert.equal(result.status, "success");
  assert.equal(received[0].event, "stage");
  assert.equal(received[0].data.stage, "extract");
});

test("stream surfaces structured upstream errors instead of accepting an incomplete result", async () => {
  const client = createApiClient("/api/workspace/apps/quotesense", {
    fetcher: async () => new Response(JSON.stringify({ detail: "The project session expired." }), {
      status: 401,
      headers: { "Content-Type": "application/json" },
    }),
  });
  await assert.rejects(
    () => client.stream("/api/v1/analyses/stream", new FormData(), () => {}),
    /project session expired/i,
  );
});

test("stream rejects protocol-relative or external paths before fetching", async () => {
  const client = createApiClient("/api/workspace/apps/quotesense", {
    fetcher: async () => new Response(null, { status: 204 }),
  });
  await assert.rejects(
    () => client.stream("//attacker.example/stream", new FormData(), () => {}),
    /same-origin path/i,
  );
});


test("stream parser handles split CRLF frames and multiline data fields", async () => {
  const encoder = new TextEncoder();
  const frames = [
    "event: stage\r\n",
    "data: {\"stage\":\"extract\",\r\n",
    'data: "status":"completed"}\r\n',
    "\r\n",
    "event: result\r\n",
    'data: {"status":"success"}\r\n',
    "\r\n",
  ].join("");
  const body = new ReadableStream({
    start(controller) {
      const split = frames.indexOf("\r\n\r\n") + 2;
      controller.enqueue(encoder.encode(frames.slice(0, split)));
      controller.enqueue(encoder.encode(frames.slice(split)));
      controller.close();
    },
  });
  const client = createApiClient("/api/workspace/apps/quotesense", {
    fetcher: async () => new Response(body, {
      status: 200,
      headers: { "Content-Type": "text/event-stream; charset=utf-8" },
    }),
  });
  const received = [];
  const result = await client.stream("/api/v1/analyses/stream", new FormData(), event => received.push(event));
  assert.equal(received[0].event, "stage");
  assert.deepEqual(received[0].data, { stage: "extract", status: "completed" });
  assert.deepEqual(result, { status: "success" });
});


test("stream parser rejects an in-band error event and cancels the reader", async () => {
  let cancelled = false;
  const encoder = new TextEncoder();
  const body = new ReadableStream({
    start(controller) {
      controller.enqueue(encoder.encode('event: error\ndata: {"detail":"Extraction failed safely."}\n\n'));
    },
    cancel() {
      cancelled = true;
    },
  });
  const client = createApiClient("/api/workspace/apps/quotesense", {
    fetcher: async () => new Response(body, {
      status: 200,
      headers: { "Content-Type": "text/event-stream" },
    }),
  });
  await assert.rejects(
    () => client.stream("/api/v1/analyses/stream", new FormData(), () => {}),
    /Extraction failed safely/,
  );
  assert.equal(cancelled, true);
});


test("stream forwards AbortSignal to the same-origin fetch", async () => {
  const controller = new AbortController();
  let receivedSignal;
  const encoder = new TextEncoder();
  const body = new ReadableStream({
    start(streamController) {
      streamController.enqueue(encoder.encode('event: result\ndata: {"status":"success"}\n\n'));
      streamController.close();
    },
  });
  const client = createApiClient("/api/workspace/apps/quotesense", {
    fetcher: async (_url, init) => {
      receivedSignal = init.signal;
      return new Response(body, {
        status: 200,
        headers: { "Content-Type": "text/event-stream" },
      });
    },
  });
  await client.stream("/api/v1/analyses/stream", new FormData(), () => {}, controller.signal);
  assert.equal(receivedSignal, controller.signal);
});
