import { describe, expect, it } from "vitest";
import {
  composeOpeningHours,
  formatClock,
  KENNEDY_BARRIOS,
  OPENING_DAYS,
  parseOpeningHours,
  readBarrioOptions,
} from "@/lib/store-schedule";

describe("formatClock", () => {
  it("renders the 12-hour label the cards show", () => {
    expect(formatClock("06:00")).toBe("6:00 a.m.");
    expect(formatClock("13:30")).toBe("1:30 p.m.");
  });

  it("keeps midnight and noon on 12", () => {
    expect(formatClock("00:00")).toBe("12:00 a.m.");
    expect(formatClock("12:00")).toBe("12:00 p.m.");
    expect(formatClock("12:45")).toBe("12:45 p.m.");
  });
});

describe("composeOpeningHours", () => {
  it("builds the stored string from the three controls", () => {
    expect(
      composeOpeningHours({
        days: "Lun–Sáb",
        opensAt: "06:00",
        closesAt: "13:00",
      }),
    ).toBe("Lun–Sáb · 6:00 a.m. – 1:00 p.m.");
  });

  it("returns an empty value when a control is missing", () => {
    expect(composeOpeningHours({ days: "Lun–Vie" })).toBe("");
    expect(
      composeOpeningHours({ days: "", opensAt: "08:00", closesAt: "18:00" }),
    ).toBe("");
  });
});

describe("parseOpeningHours", () => {
  it("reads every schedule the demo seed stores", () => {
    const seeds = [
      "Lun–Dom · 6:00 a.m. – 8:00 p.m.",
      "Lun–Dom · 6:30 a.m. – 7:30 p.m.",
      "Lun–Vie · 8:00 a.m. – 8:00 p.m.",
      "Lun–Sáb · 7:00 a.m. – 9:00 p.m.",
    ];

    for (const seed of seeds) {
      const parsed = parseOpeningHours(seed);
      expect(parsed, seed).not.toBeNull();
      expect(composeOpeningHours(parsed!)).toBe(seed);
    }
  });

  it("accepts 24-hour text with a spelled-out day range", () => {
    expect(parseOpeningHours("Lun a Sáb 06:00-13:00")).toEqual({
      days: "Lun–Sáb",
      opensAt: "06:00",
      closesAt: "13:00",
    });
  });

  it("refuses a value the controls cannot represent", () => {
    expect(parseOpeningHours("")).toBeNull();
    expect(parseOpeningHours("Abierto siempre")).toBeNull();
    expect(parseOpeningHours("Lun–Vie · 6:00 a.m.")).toBeNull();
    expect(
      parseOpeningHours("Lunes a sábado, 8:00 a.m. a 7:00 p.m."),
    ).toBeNull();
  });
});

describe("readBarrioOptions", () => {
  it("uses the rows the database returned", () => {
    expect(
      readBarrioOptions([{ barrio: "Castilla" }, { barrio: "Timiza" }]),
    ).toEqual(["Castilla", "Timiza"]);
  });

  it("falls back to the Kennedy list when the read fails or is empty", () => {
    expect(readBarrioOptions(null)).toEqual([...KENNEDY_BARRIOS]);
    expect(readBarrioOptions([])).toEqual([...KENNEDY_BARRIOS]);
    expect(readBarrioOptions([{ barrio: "" }])).toEqual([...KENNEDY_BARRIOS]);
  });

  it("lists the barrios the store form offers", () => {
    expect(KENNEDY_BARRIOS).toHaveLength(7);
    expect(KENNEDY_BARRIOS).toContain("Castilla");
    expect(OPENING_DAYS).toContain("Lun–Dom");
  });
});
