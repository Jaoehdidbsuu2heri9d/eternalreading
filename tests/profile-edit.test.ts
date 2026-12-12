import { expect, test } from "bun:test";
import { readFileSync } from "node:fs";

const profile = readFileSync("src/routes/_authenticated/perfil.$username.tsx", "utf8");
const dialog = readFileSync("src/components/ProfileEditDialog.tsx", "utf8");
const form = readFileSync("src/components/ProfileDetailsForm.tsx", "utf8");
const settings = readFileSync("src/routes/_authenticated/configuracoes.tsx", "utf8");
const avatar = readFileSync("src/components/AvatarUploader.tsx", "utf8");

test("somente o dono encontra o editor no próprio perfil", () => {
  expect(profile).toContain("const isMe = user?.id === p.id");
  expect(profile).toMatch(/\{isMe && user && \([\s\S]*?<ProfileEditDialog key=\{p.id\} profile=\{p\} userId=\{user.id\}/);
  expect(dialog).toContain("if (profile.id !== userId) return null");
  expect(dialog).toContain("<DialogTrigger asChild>");
  expect(dialog).toContain("Editar perfil");
  expect(dialog).toContain("<AvatarUploader profile={profile} />");
  expect(dialog).toContain('to="/personalizar"');
  expect(dialog).toContain("overflow-y-auto");
});

test("identidade é salva pelo mesmo formulário sem alterar privilégios ou avatar antigo", () => {
  expect(settings).toContain("<ProfileDetailsForm");
  expect(settings).toContain("showAnimations");
  expect(dialog).toContain("<ProfileDetailsForm");
  expect(form).toContain("if (userId !== profile.id)");
  expect(form).toContain('.eq("id", userId)');
  expect(form).toContain('.select("id")');
  expect(form).toContain("max(40");
  expect(form).toContain("max(300");
  expect(form).toContain("...(showAnimations ? { achievement_animations: animations } : {})");
  expect(form).not.toMatch(/\b(?:xp|level|plan|username|avatar_url|avatar_path)\s*:/);
  expect(form).toContain("save.isPending");
  expect(form).toContain('["profile-by-username"]');
  expect(form).toContain('["reading-leaderboard"]');
  expect(avatar).toContain('["reading-leaderboard"]');
});
