export async function api<T>(url: string, init?: RequestInit): Promise<T> {
  const headers = new Headers(init?.headers);
  if (typeof init?.body === "string" && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }
  const r = await fetch(url, { ...init, headers });
  if (r.status === 401 && !url.startsWith("/api/auth/") && !location.pathname.startsWith("/login")) {
    location.href = "/login";
    return new Promise<T>(() => {});
  }
  if (!r.ok) {
    const erro = await r.json().catch(() => null);
    throw new Error(erro?.detail || erro?.message || erro?.title || "A API não respondeu. O backend está rodando?");
  }
  return r.status === 204 ? (undefined as T) : r.json();
}

/** Reduz a foto no navegador antes de enviar (economiza upload e tokens). */
export async function prepararImagem(arquivo: File) {
  const bmp = await createImageBitmap(arquivo);
  try {
    const f = Math.min(1, 1500 / Math.max(bmp.width, bmp.height));
    const c = document.createElement("canvas");
    c.width = Math.round(bmp.width * f);
    c.height = Math.round(bmp.height * f);
    const ctx = c.getContext("2d")!;
    ctx.fillStyle = "#fff";
    ctx.fillRect(0, 0, c.width, c.height);
    ctx.drawImage(bmp, 0, 0, c.width, c.height);
    const src = c.toDataURL("image/jpeg", 0.85);
    const blob = await new Promise<Blob>((resolve, reject) =>
      c.toBlob((b) => (b ? resolve(b) : reject(new Error("Não foi possível preparar a imagem"))), "image/jpeg", 0.85),
    );
    return { src, blob, w: c.width, h: c.height };
  } finally {
    bmp.close();
  }
}
