import { expect, test } from "bun:test";
import { authDeadline, authMessage } from "../src/lib/auth-request";

test("só credenciais inválidas pedem para conferir a senha", () => {
  expect(authMessage({ code: "invalid_credentials" })).toContain("senha");
  expect(authMessage({ status: 429 })).toContain("tentativas");
  expect(authMessage({ code: "email_not_confirmed" })).toContain("Confirme");
  expect(authMessage({ status: 503 })).toContain("internet");
  expect(authMessage({})).not.toContain("senha");
});

test("uma consulta de sessão pendente não bloqueia a navegação indefinidamente", async () => {
  await expect(authDeadline(new Promise<never>(() => {}), 5)).rejects.toThrow("Tempo");
  expect(await authDeadline(Promise.resolve("ok"))).toBe("ok");
  await expect(authDeadline(Promise.reject(new Error("offline")))).rejects.toThrow("offline");
});
