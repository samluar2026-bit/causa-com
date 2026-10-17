// Embedded HTTPS previews need a partitioned cross-site cookie. Local HTTP
// development cannot set Secure cookies, so it keeps a first-party cookie.
export function guestCookieOptions(secure: boolean) {
  return {
    httpOnly: true,
    sameSite: secure ? "none" as const : "lax" as const,
    path: "/",
    maxAge: 30 * 86400,
    secure,
    partitioned: secure,
  };
}