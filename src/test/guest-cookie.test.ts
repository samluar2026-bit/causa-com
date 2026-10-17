import { describe, expect, it } from "vitest";
import { guestCookieOptions } from "@/lib/guest-cookie";

describe("Private visitor cookies", () => {
  it("allows the embedded HTTPS preview to retain its own private session", () => {
    expect(guestCookieOptions(true)).toEqual({
      httpOnly: true, sameSite: "none", path: "/", maxAge: 2592000,
      secure: true, partitioned: true,
    });
  });
  it("keeps cookies usable on local HTTP", () => {
    expect(guestCookieOptions(false)).toEqual({
      httpOnly: true, sameSite: "lax", path: "/", maxAge: 2592000,
      secure: false, partitioned: false,
    });
  });
});