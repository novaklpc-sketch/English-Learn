import { expect, test } from "@playwright/test";
import { connect, mockServices } from "./helpers";

test("bug: o progresso da sessão do dia sobrevive ao app ser fechado", async ({ page }) => {
  await page.goto("/#/");
  const conversa = page.getByTestId("block-conversa");
  await conversa.getByRole("button", { name: /Conversa com IA/ }).click();
  await conversa.getByRole("button", { name: "Iniciar" }).click();
  await page.waitForTimeout(2200);
  await page.reload();
  await expect(page.getByTestId("block-conversa")).toContainText("Em andamento");
  await expect(page.getByTestId("block-conversa")).not.toContainText("0:00 de");
});

test("bug: a conversa sobrevive ao app ser recarregado", async ({ page }) => {
  await mockServices(page);
  await page.goto("/#/config");
  await page.getByLabel("Chave da API da Anthropic").fill("sk-ant-test");
  await page.route("https://api.anthropic.com/**", async (route) => {
    const CORS = { "access-control-allow-origin": "*", "access-control-allow-headers": "*" };
    if (route.request().method() === "OPTIONS") return route.fulfill({ status: 204, headers: CORS });
    const ev = (e: string, d: unknown) => `event: ${e}\ndata: ${JSON.stringify(d)}\n\n`;
    const sse =
      ev("message_start", { type: "message_start", message: { id: "m", type: "message", role: "assistant", model: "claude-opus-5-5", content: [], stop_reason: null, stop_sequence: null, usage: { input_tokens: 1, output_tokens: 1 } } }) +
      ev("content_block_start", { type: "content_block_start", index: 0, content_block: { type: "text", text: "" } }) +
      ev("content_block_delta", { type: "content_block_delta", index: 0, delta: { type: "text_delta", text: "Hi! Are you new here?" } }) +
      ev("content_block_stop", { type: "content_block_stop", index: 0 }) +
      ev("message_delta", { type: "message_delta", delta: { stop_reason: "end_turn", stop_sequence: null }, usage: { output_tokens: 5 } }) +
      ev("message_stop", { type: "message_stop" });
    return route.fulfill({ status: 200, headers: { ...CORS, "content-type": "text/event-stream" }, body: sse });
  });
  await page.goto("/#/conversa");
  await page.getByRole("button", { name: "Começar conversa" }).click();
  await expect(page.getByTestId("turn-assistant").first()).toContainText("Are you new here?");
  await page.reload();
  await expect(page.getByTestId("turn-assistant").first()).toContainText("Are you new here?");
});

test("bug: Apagar tudo também desconecta o Spotify e apaga as letras guardadas", async ({ page }) => {
  await mockServices(page);
  await connect(page);
  await page.getByRole("list", { name: "Mais ouvidas no mês" }).getByRole("button", { name: /Morning Road/ }).click();
  await expect(page.getByTestId("lyrics")).toContainText("Hold on");
  await page.goto("/#/config");
  page.once("dialog", (d) => d.accept());
  await page.getByRole("button", { name: "Apagar tudo" }).click();
  await expect(page.getByRole("status").filter({ hasText: "apagados" })).toBeVisible();
  const left = await page.evaluate(async () => {
    const keys = Object.keys(localStorage).filter((k) => k.startsWith("english-learn-spotify"));
    const idb = await new Promise<string[]>((res) => {
      const r = indexedDB.open("keyval-store");
      r.onsuccess = () => {
        const req = r.result.transaction("keyval").objectStore("keyval").getAllKeys();
        req.onsuccess = () => res(req.result.map(String));
      };
    });
    return { keys, lyrics: idb.filter((k) => k.startsWith("lyrics:")) };
  });
  expect(left).toEqual({ keys: [], lyrics: [] });
  await expect(page.getByTestId("spotify-card")).not.toContainText("Conectado como");
});
