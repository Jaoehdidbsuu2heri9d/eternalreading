/** Bound waits for session reads and email requests. Never retry mutations silently. */
export async function authDeadline<T>(request: PromiseLike<T>, ms = 15000): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      request,
      new Promise<never>((_, reject) => {
        timer = setTimeout(() => reject(new Error("Tempo de conexão esgotado.")), ms);
      }),
    ]);
  } finally {
    clearTimeout(timer);
  }
}

export function authMessage(error: { code?: string | undefined; status?: number | undefined }) {
  if (
    error.status === 429 ||
    error.code === "over_request_rate_limit" ||
    error.code === "over_email_send_rate_limit"
  )
    return "Muitas tentativas. Aguarde alguns minutos antes de tentar de novo.";
  if (error.code === "email_not_confirmed")
    return "Confirme seu e-mail para entrar. Confira também a caixa de spam.";
  if (error.code === "invalid_credentials")
    return "Confira o e-mail e a senha. Se não lembrar a senha, use o link de recuperação.";
  if (error.code === "user_banned")
    return "Acesso suspenso. Entre em contato com a equipe da Eternal.";
  return "Não foi possível conectar à Eternal. Verifique sua internet e tente novamente.";
}
