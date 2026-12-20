import { expect, test, type Page, type Route } from "@playwright/test";

const CORS = {
  "access-control-allow-origin": "*",
  "access-control-allow-headers": "*",
  "access-control-allow-methods": "POST, OPTIONS",
};

const FEEDBACK = {
  errors: [
    {
      said: "I have 30 years",
      hint: "How do we say age in English? Try again with the verb 'to be'.",
      correct: "I'm 30 years old",
      explanation: "Em inglês, idade usa o verbo to be.",
    },
  ],
  expressions: [{ instead_of: "I work with marketing", natural: "I work in marketing" }],
  strength: "Você fez boas perguntas de acompanhamento.",
};

const ASSESSMENT = {
  range: "A2",
  accuracy: "A2",
  fluency: "B1",
  coherence: "A2",
  overall: "A2",
  tips: ["Use mais conectores.", "Treine o passado simples.", "Fale frases mais longas."],
};

let replies = 0;

function sse(text: string): string {
  const events = [
    ["message_start", { type: "message_start", message: { id: "msg_1", type: "message", role: "assistant", model: "claude-opus-5-5", content: [], stop_reason: null, stop_sequence: null, usage: { input_tokens: 10, output_tokens: 1 } } }],
    ["content_block_start", { type: "content_block_start", index: 0, content_block: { type: "text", text: "" } }],
    ...text.split(" ").map((w, i) => ["content_block_delta", { type: "content_block_delta", index: 0, delta: { type: "text_delta", text: (i ? " " : "") + w } }]),
    ["content_block_stop", { type: "content_block_stop", index: 0 }],
    ["message_delta", { type: "message_delta", delta: { stop_reason: "end_turn", stop_sequence: null }, usage: { output_tokens: 20 } }],
    ["message_stop", { type: "message_stop" }],
  ] as const;
  return events.map(([e, d]) => `event: ${e}\ndata: ${JSON.stringify(d)}\n\n`).join("");
}

function message(json: unknown) {
  return {
    id: "msg_2",
    type: "message",
    role: "assistant",
    model: "claude-opus-5-5",
    content: [{ type: "text", text: JSON.stringify(json) }],
    stop_reason: "end_turn",
    stop_sequence: null,
    usage: { input_tokens: 100, output_tokens: 100 },
  };
}

const requests: Record<string, unknown>[] = [];

async function mockApi(route: Route) {
  const req = route.request();
  if (req.method() === "OPTIONS") return route.fulfill({ status: 204, headers: CORS });
  const body = req.postDataJSON() as Record<string, unknown>;
  requests.push(body);
  if (body.stream) {
    replies++;
    const text = replies === 1 ? "Hi! I'm Alex from the design team. Are you new here?" : "Nice! What do you do in your team?";
    return route.fulfill({ status: 200, headers: { ...CORS, "content-type": "text/event-stream" }, body: sse(text) });
  }
  const system = String(body.system ?? "");
  const json = system.includes("feedback") ? FEEDBACK : ASSESSMENT;
  return route.fulfill({ status: 200, headers: { ...CORS, "content-type": "application/json" }, body: JSON.stringify(message(json)) });
}

async function setup(page: Page) {
  page.on("pageerror", (e) => console.log("PAGEERROR", e.message, e.stack?.split("\n").slice(0, 4).join(" | ")));
  page.on("console", (m) => m.type() === "error" && console.log("CONSOLE", m.text()));
  await page.route("https://api.anthropic.com/**", mockApi);
  await page.goto("/#/config");
  await page.getByLabel("Chave da API da Anthropic").fill("sk-ant-test-key");
}

test("diagnóstico, sessão diária, conversa com feedback e cartão", async ({ page }) => {
  await setup(page);

  // R1: diagnóstico
  await page.goto("/#/diagnostico");
  await page.getByLabel("Nota (0 a 100)").fill("45");
  await expect(page.getByLabel("Nível CEFR")).toHaveValue("B1");
  await page
    .getByLabel(/Transcrição/)
    .fill("I work as a marketing analyst in a big company and last month I have a problem with a client because the report was late and I need to fix it fast");
  await page.getByRole("button", { name: "Avaliar minha fala com IA" }).click();
  await expect(page.getByTestId("assessment")).toContainText("A2");
  const result = page.getByTestId("result");
  await expect(result).toContainText("Nível de entrada (o menor dos dois): A2");
  await expect(result).toContainText("Fase 1");
  await page.getByRole("button", { name: "Aplicar e começar" }).click();

  // R2: sessão diária
  await expect(page.getByRole("heading", { name: "Apresentar-se" })).toBeVisible();
  const conversa = page.getByTestId("block-conversa");
  await conversa.getByRole("button", { name: /Conversa com IA/ }).click();
  await conversa.getByRole("button", { name: "Iniciar" }).click();
  await expect(conversa).toContainText("Em andamento");
  await page.waitForTimeout(2100);
  await conversa.getByRole("button", { name: "Pausar" }).click();
  await expect(conversa).toContainText("Pausado");
  await expect(conversa).not.toContainText("0:00 /");
  await conversa.getByRole("button", { name: "Continuar" }).click();
  await conversa.getByRole("button", { name: "Concluir" }).click();
  await expect(conversa).toContainText("Concluído");
  await page.getByTestId("block-pronuncia").getByRole("button", { name: /Pronúncia/ }).click();
  await page.getByTestId("block-pronuncia").getByRole("button", { name: "Pular" }).click();
  await expect(page.getByTestId("block-pronuncia")).toContainText("Pulado");
  await page.getByRole("button", { name: "Concluir sessão" }).click();
  await expect(page.getByText("Sessão registrada")).toBeVisible();

  // R3: conversa
  await page.goto("/#/conversa");
  await page.getByRole("button", { name: "Começar conversa" }).click();
  await expect(page.getByTestId("turn-assistant").first()).toContainText("Are you new here?");
  await page.getByRole("button", { name: "Digitar" }).click();
  await page.getByLabel("Sua resposta").fill("Yes, I have 30 years and I work with marketing.");
  await page.getByRole("button", { name: "Enviar" }).click();
  await expect(page.getByTestId("turn-assistant").nth(1)).toContainText("What do you do in your team?");

  const chatReq = requests.find((r) => r.stream) as Record<string, unknown>;
  expect(chatReq.model).toBe("claude-opus-5-5");
  expect(String(chatReq.system)).toContain("Do not correct the learner's mistakes during the conversation");
  expect(chatReq.fallbacks).toBe("default");

  // R4: feedback com autocorreção
  await page.getByRole("button", { name: "Feedback" }).click();
  const err = page.getByTestId("error-0");
  await expect(err).toContainText("I have 30 years");
  await expect(err).toContainText("Try again with the verb");
  await expect(err).not.toContainText("I'm 30 years old");
  await err.getByLabel("Tente corrigir você mesmo:").fill("I'm 30 years old.");
  await err.getByRole("button", { name: "Verificar" }).click();
  await expect(err).toContainText("Exatamente isso!");
  await expect(err).toContainText("I'm 30 years old");
  await err.getByRole("button", { name: "Criar cartão" }).click();
  await expect(err.getByRole("button", { name: "Cartão criado" })).toBeDisabled();

  // R5: o cartão novo não vence hoje e aparece no caderno
  await page.goto("/#/revisao");
  await expect(page.getByTestId("due-count")).toHaveText("0 para hoje");
  await page.goto("/#/revisao?tab=caderno");
  await expect(page.getByText("I'm 30 years old")).toBeVisible();

  // R8: progresso registra a sessão
  await page.goto("/#/progresso");
  await expect(page.getByTestId("streak")).toHaveText("1");

  // R9: os dados sobrevivem a recarregar a página
  await page.reload();
  await expect(page.getByTestId("streak")).toHaveText("1");
});

test("o cartão volta no dia seguinte e a revisão funciona", async ({ page }) => {
  await page.clock.install({ time: new Date("2026-12-19T10:00:00") });
  await page.goto("/#/revisao?tab=caderno");
  await page.getByLabel("Frente (frase com erro ou contexto)").fill("I have 30 years");
  await page.getByLabel("Verso (forma correta)").fill("I'm 30 years old");
  await page.getByRole("button", { name: "Adicionar cartão" }).click();
  await page.goto("/#/revisao");
  await expect(page.getByTestId("due-count")).toHaveText("0 para hoje");

  await page.clock.setSystemTime(new Date("2026-12-20T10:00:00"));
  await page.reload();
  await expect(page.getByTestId("due-count")).toHaveText("1 para hoje");
  await page.getByRole("button", { name: "Mostrar resposta" }).click();
  await page.getByRole("button", { name: "Bom" }).click();
  await expect(page.getByTestId("due-count")).toHaveText("0 para hoje");
});

test("trilha: trocar de fase muda as tarefas", async ({ page }) => {
  await page.goto("/#/trilha");
  await page.getByRole("tab", { name: "Fase 3" }).click();
  await expect(page.getByRole("heading", { name: "Conduzir uma reunião" })).toBeVisible();
  await expect(page.locator(".task")).toHaveCount(11);
  await page.getByTestId("task-p3-pitch").getByRole("button", { name: "Usar esta tarefa" }).click();
  await page.goto("/#/");
  await expect(page.getByRole("heading", { name: /Pitch de 2 minutos/ })).toBeVisible();
});

test.describe("celular de 360 px", () => {
  test.use({ viewport: { width: 360, height: 740 } });
  for (const path of ["/", "/diagnostico", "/conversa", "/revisao", "/revisao?tab=caderno", "/pronuncia", "/mais", "/progresso", "/trilha", "/config", "/design"]) {
    test(`sem rolagem horizontal em ${path}`, async ({ page }) => {
      await page.goto(`/#${path}`);
      await page.waitForLoadState("networkidle");
      await expect(page.locator("main")).not.toContainText("Carregando");
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      expect(overflow).toBeLessThanOrEqual(0);
    });
  }
});

test("exportar, apagar e importar devolve os dados", async ({ page }) => {
  await page.goto("/#/revisao?tab=caderno");
  await page.getByLabel("Frente (frase com erro ou contexto)").fill("He go to work");
  await page.getByLabel("Verso (forma correta)").fill("He goes to work");
  await page.getByRole("button", { name: "Adicionar cartão" }).click();

  await page.goto("/#/config");
  await page.getByLabel("Chave da API da Anthropic").fill("sk-ant-secret-key");
  const downloadPromise = page.waitForEvent("download");
  await page.getByRole("button", { name: "Exportar JSON" }).click();
  const download = await downloadPromise;
  const file = await download.path();
  const fs = await import("node:fs");
  const content = fs.readFileSync(file, "utf8");
  expect(content).toContain("He goes to work");
  expect(content).not.toContain("sk-ant-secret-key");

  page.once("dialog", (d) => d.accept());
  await page.getByRole("button", { name: "Apagar tudo" }).click();
  await expect(page.getByRole("status")).toHaveText("Todos os dados foram apagados.");
  await expect(page.getByLabel("Chave da API da Anthropic")).toHaveValue("");
  await page.goto("/#/revisao?tab=caderno");
  await expect(page.getByText("Todos os cartões (0)")).toBeVisible();

  await page.goto("/#/config");
  await page.getByTestId("import-file").setInputFiles(file);
  await expect(page.getByRole("status")).toHaveText("Backup importado.");
  await page.goto("/#/revisao?tab=caderno");
  await expect(page.getByText("He goes to work")).toBeVisible();
});

test("pronúncia: a fala reconhecida é comparada palavra a palavra", async ({ page }) => {
  // Reconhecimento de fala simulado: devolve uma frase com "three" trocado por "tree".
  await page.addInitScript(() => {
    class FakeRecognition {
      lang = "";
      continuous = false;
      interimResults = false;
      onresult: ((e: unknown) => void) | null = null;
      onerror: ((e: unknown) => void) | null = null;
      onend: (() => void) | null = null;
      start() {
        setTimeout(() => {
          const result = Object.assign([{ transcript: "I think there are tree things to discuss" }], { isFinal: true });
          this.onresult?.({ resultIndex: 0, results: [result] });
          this.onend?.();
        }, 100);
      }
      stop() {}
      abort() {}
    }
    (window as unknown as { SpeechRecognition: unknown }).SpeechRecognition = FakeRecognition;
  });
  await page.goto("/#/pronuncia");
  await page.getByLabel("Som").selectOption({ label: "5. TH" });
  const practice = page.locator(".practice", { hasText: "I think there are three things to discuss." });
  await practice.getByRole("button", { name: /Repetir/ }).click();
  await expect(practice.locator(".w-missing")).toHaveText("three");
  await expect(practice.locator(".w-extra")).toHaveText("tree");
  await expect(practice).toContainText("88% das palavras reconhecidas");
});

test("nenhum dado sai do navegador além das chamadas à API de IA", async ({ page }) => {
  const external = new Set<string>();
  page.on("request", (r) => {
    const host = new URL(r.url()).host;
    if (host !== "localhost:4173") external.add(host);
  });
  await setup(page);
  for (const path of ["/", "/diagnostico", "/revisao", "/pronuncia", "/mais", "/progresso", "/trilha", "/config", "/design"]) {
    await page.goto(`/#${path}`);
    await page.waitForLoadState("networkidle");
  }
  await page.goto("/#/conversa");
  await page.getByRole("button", { name: "Começar conversa" }).click();
  await expect(page.getByTestId("turn-assistant").first()).toBeVisible();
  expect([...external]).toEqual(["api.anthropic.com"]);
});

test("barra de abas: Mais leva às telas secundárias e marca a aba ativa", async ({ page }) => {
  await page.goto("/#/");
  const nav = page.getByRole("navigation", { name: "Principal" });
  await expect(nav.getByRole("link")).toHaveCount(5);
  await nav.getByRole("link", { name: "Mais" }).click();
  await page.getByRole("link", { name: /Progresso/ }).click();
  await expect(page.getByRole("heading", { name: "Progresso" })).toBeVisible();
  await expect(nav.getByRole("link", { name: "Mais" })).toHaveAttribute("aria-current", "page");
  await page.getByRole("link", { name: "Voltar" }).click();
  await expect(page.getByRole("heading", { name: "Mais" })).toBeVisible();
});

test("tema escuro escolhido em Configurações muda as cores", async ({ page }) => {
  await page.goto("/#/config");
  const bg = () => page.evaluate(() => getComputedStyle(document.body).backgroundColor);
  await page.getByRole("tab", { name: "Claro" }).click();
  expect(await bg()).toBe("rgb(243, 246, 250)");
  await page.getByRole("tab", { name: "Escuro" }).click();
  expect(await bg()).toBe("rgb(13, 22, 36)");
  await page.reload();
  expect(await bg()).toBe("rgb(13, 22, 36)");
});

test.describe("modo escuro do sistema", () => {
  test.use({ colorScheme: "dark" });
  test("tema automático segue o sistema", async ({ page }) => {
    await page.goto("/#/");
    expect(await page.evaluate(() => getComputedStyle(document.body).backgroundColor)).toBe("rgb(13, 22, 36)");
  });
});
