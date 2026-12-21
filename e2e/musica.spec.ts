import { expect, test } from "@playwright/test";
import { makeGaps } from "../src/lib/gaps";
import { connect, LINES, mockServices } from "./helpers";

test("Spotify: login, escolher música, letra sincronizada e player", async ({ page }) => {
  const { player } = await mockServices(page);
  await connect(page);
  await expect(page).toHaveURL(/#\/musica\?tab=spotify/);
  expect(page.url()).not.toContain("code=");

  // as quatro origens do Spotify
  await expect(page.getByRole("list", { name: "Mais ouvidas no mês" }).getByText("Morning Road")).toBeVisible();
  await page.getByRole("tab", { name: "Curtidas" }).click();
  await expect(page.getByRole("list", { name: "Curtidas" }).getByText("Morning Road")).toBeVisible();
  await page.getByRole("tab", { name: "Playlists" }).click();
  await page.getByRole("button", { name: /English songs/ }).click();
  await page.getByRole("list", { name: "English songs" }).getByRole("button", { name: /Morning Road/ }).click();

  // letra e player
  await expect(page.getByTestId("lyrics")).toContainText("Hold on to the light");
  await page.getByRole("button", { name: "Tocar", exact: true }).click();
  expect(player.calls[0]).toContain('"uris":["spotify:track:trk1"]');
  await expect(page.locator(".lyric.now")).toContainText("I'm gonna pick it up tonight", { timeout: 4000 });
  await expect(page.locator(".lyric.now")).toContainText("We were walking", { timeout: 4000 });
  await page.getByRole("button", { name: "Pausar" }).click();
  expect(player.calls).toContain("pause");

  // tocar a partir de um verso
  await page.getByRole("button", { name: "Tocar a partir de: Every morning feels brand new" }).click();
  await expect.poll(() => player.calls.find((c) => c.startsWith("seek"))).toBe("seek 3500");
});

test("lacunas: pausa no fim do verso, corrige e registra o resultado", async ({ page }) => {
  const { player } = await mockServices(page);
  await connect(page);
  await page.getByRole("list", { name: "Mais ouvidas no mês" }).getByRole("button", { name: /Morning Road/ }).click();
  await page.getByRole("tab", { name: "Lacunas" }).click();

  // fase 1 (padrão): 1 lacuna por verso
  const gaps = makeGaps(LINES, 1, "sp:trk1");
  const expected = gaps.flatMap((l) => l.gaps.map((g) => l.tokens[g].text));
  const inputs = page.getByTestId("gaps").locator("input");
  await expect(inputs).toHaveCount(expected.length);

  // com lacunas em branco, a música pausa quando o primeiro verso termina
  await page.getByRole("button", { name: "Tocar", exact: true }).click();
  await expect.poll(() => player.calls.includes("pause"), { timeout: 6000 }).toBe(true);

  for (let i = 0; i < expected.length; i++) await inputs.nth(i).fill(expected[i].replace(/[^\p{L}\p{N}']/gu, "").toUpperCase());
  await page.getByRole("button", { name: "Corrigir" }).click();
  await expect(page.getByRole("status").filter({ hasText: "certas" })).toContainText(`${expected.length} de ${expected.length} certas (100%)`);

  await page.goto("/#/musica");
  await expect(page.getByRole("list", { name: "Praticadas recentemente" })).toContainText("100%");
});

test("ditado, cantar e explicação com IA", async ({ page }) => {
  const { player, ai } = await mockServices(page);
  await connect(page);
  await page.getByRole("list", { name: "Mais ouvidas no mês" }).getByRole("button", { name: /Morning Road/ }).click();

  // ditado do verso 2
  await page.getByRole("tab", { name: "Ditado" }).click();
  await page.getByRole("button", { name: "Próximo" }).click();
  await page.getByRole("button", { name: "Tocar o verso" }).click();
  await expect.poll(() => player.calls.some((c) => c.includes('"position_ms":2000'))).toBe(true);
  await page.getByLabel("O que você ouviu").fill("we were walking down the empty road");
  await page.getByRole("button", { name: "Verificar" }).click();
  await expect(page.getByText("100% das palavras do verso")).toBeVisible();

  // explicação: só os versos escolhidos vão para a IA
  await page.getByRole("tab", { name: "Letra" }).click();
  await page.getByRole("button", { name: "I'm gonna pick it up tonight", exact: true }).click();
  await page.getByRole("button", { name: "Explicar com IA" }).click();
  const panel = page.getByTestId("explain");
  await expect(panel).toContainText("Forma falada de going to.");
  const sent = JSON.stringify(ai[0]);
  expect(sent).toContain("I'm gonna pick it up tonight");
  expect(sent).not.toContain("Hold on to the light");
  await panel.getByRole("button", { name: "Criar cartão" }).click();
  await page.goto("/#/revisao?tab=caderno");
  await expect(page.getByText("going to", { exact: true })).toBeVisible();

  // o tempo na tela de música entrou na etapa Ouvir da sessão
  await page.goto("/#/");
  await expect(page.getByTestId("block-input")).not.toContainText("A fazer");
});

test("sem Spotify: buscar nas letras e praticar", async ({ page }) => {
  await mockServices(page);
  await page.goto("/#/musica?tab=buscar");
  await page.getByLabel("Artista ou música").fill("testers morning road");
  await page.getByRole("button", { name: "Buscar", exact: true }).click();
  await page.getByRole("list", { name: "Resultados" }).getByRole("button", { name: /Morning Road/ }).click();
  await expect(page.getByTestId("lyrics")).toContainText("Every morning feels brand new");
  await expect(page.getByRole("link", { name: "Ouvir no YouTube" })).toBeVisible();
  await expect(page.getByTestId("player")).toHaveCount(0);
});

test("o backup exportado não leva letras nem o acesso ao Spotify", async ({ page }) => {
  await mockServices(page);
  await connect(page);
  await page.getByRole("list", { name: "Mais ouvidas no mês" }).getByRole("button", { name: /Morning Road/ }).click();
  await expect(page.getByTestId("lyrics")).toContainText("Hold on");
  await page.goto("/#/config");
  const download = page.waitForEvent("download");
  await page.getByRole("button", { name: "Exportar JSON" }).click();
  const fs = await import("node:fs");
  const content = fs.readFileSync(await (await download).path(), "utf8");
  expect(content).toContain("Morning Road");
  expect(content).not.toContain("Hold on to the light");
  expect(content).not.toContain('"tok"');
  expect(content).not.toContain("ref");
});

test.describe("celular de 360 px", () => {
  test.use({ viewport: { width: 360, height: 740 } });
  test("telas de música sem rolagem lateral", async ({ page }) => {
    await mockServices(page);
    await connect(page);
    for (const tab of ["", "?tab=spotify", "?tab=buscar"]) {
      await page.goto(`/#/musica${tab}`);
      await page.waitForTimeout(300);
      expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);
    }
    await page.getByRole("tab", { name: "Spotify", exact: true }).click();
    await page.getByRole("list", { name: "Mais ouvidas no mês" }).getByRole("button", { name: /Morning Road/ }).click();
    for (const mode of ["Letra", "Lacunas", "Ditado", "Cantar"]) {
      await page.getByRole("tab", { name: mode }).click();
      expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);
    }
  });
});
