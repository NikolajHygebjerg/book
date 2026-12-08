function decodeAccessKeyParam(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return "";
  try {
    return decodeURIComponent(trimmed).trim();
  } catch {
    return trimmed;
  }
}

export function readPromoAccessKeyFromSearchParams(
  params: Record<string, string | string[] | undefined>
): string {
  const pick = (name: string): string => {
    const value = params[name];
    if (typeof value === "string") return decodeAccessKeyParam(value);
    if (Array.isArray(value) && value[0]) return decodeAccessKeyParam(value[0]);
    return "";
  };

  return (
    pick("nogle") ||
    pick("key") ||
    pick("token") ||
    pick("kode") ||
    ""
  );
}