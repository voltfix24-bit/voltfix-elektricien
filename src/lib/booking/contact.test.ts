import { describe, expect, it } from "vitest";
import { contactIssue } from "./contact";

const goed = { name: "Jan Voorbeeld", phone: "06 12 34 56 78", email: "" };

describe("controle van naam, telefoon en e-mail", () => {
  it("laat complete gegevens door, met of zonder e-mail", () => {
    expect(contactIssue(goed, "nl")).toBeNull();
    expect(contactIssue({ ...goed, email: " jan@example.com " }, "nl")).toBeNull();
  });

  it("wijst precies één veld aan, van boven naar beneden", () => {
    expect(contactIssue({ name: " ", phone: "", email: "x" }, "nl")?.field).toBe("name");
    expect(contactIssue({ ...goed, phone: "12" }, "nl")?.field).toBe("phone");
    expect(contactIssue({ ...goed, phone: "06 1234 abcd" }, "nl")?.field).toBe("phone");
    expect(contactIssue({ ...goed, email: "jan@" }, "nl")?.field).toBe("email");
  });

  it("geeft in beide talen een eigen melding per veld", () => {
    for (const lang of ["nl", "en"] as const) {
      const texts = [
        contactIssue({ ...goed, name: "" }, lang),
        contactIssue({ ...goed, phone: "12" }, lang),
        contactIssue({ ...goed, email: "jan" }, lang),
      ].map((issue) => issue?.text);
      expect(new Set(texts).size).toBe(3);
    }
    expect(contactIssue({ ...goed, name: "" }, "nl")?.text).not.toBe(
      contactIssue({ ...goed, name: "" }, "en")?.text,
    );
  });

  it("verandert niets aan 0900-nummers: daar beslist de eigenaar nog over", () => {
    expect(contactIssue({ ...goed, phone: "0900 1234567" }, "nl")).toBeNull();
  });
});
