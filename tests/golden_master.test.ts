/**
 * Tests Vitest pour run() - valeurs issues de l'exécution réelle du script avec les vrais CSV.
 *
 * BUGS ACTIFS documentés (dus aux \r dans les CSV Windows) :
 *   - Tax = 0.00 pour tous : parts[5] vaut 'true\r' !== 'true' → taxable=false partout
 *   - currencyRate = 1.0 pour tous : 'USD\r' !== 'USD', 'GBP\r' !== 'GBP' -> fallback 1.0
 *   - Volume discount affiché dans le rapport = valeur AVANT cap MAX_DISCOUNT
 *     mais le totalDiscount appliqué est lui bien capé à 200
 *
 * Les valeurs attendues reflètent le comportement ACTUEL du script, bugs inclus,
 * de façon à détecter toute régression ou correction involontaire.
 */

import { describe, it, expect, vi, beforeEach } from "vitest";
import * as fs from "fs";

// Setup

vi.mock('fs', async (importOriginal) => {
  const actual = await importOriginal<typeof import('fs')>();
  return { ...actual, writeFileSync: vi.fn() };
});

beforeEach(() => {
  vi.resetModules();
  vi.mocked(fs.writeFileSync).mockClear();
});

async function getRun() {
  const mod = await import("../legacy/orderReportLegacy");
  return mod.run;
}

/** Extrait le bloc d'infos d'un client par son ID */
function customerBlock(output: string, customerId: string): string {
  const lines = output.split("\n");
  const start = lines.findIndex((l) => l.includes(`(${customerId})`));
  if (start === -1)
    throw new Error(`Client ${customerId} introuvable dans le rapport`);
  const end = lines.findIndex((l, i) => i > start && l.startsWith("Customer:"));
  return lines.slice(start, end === -1 ? undefined : end).join("\n");
}

// Intégrité

describe("Intégrité globale du rapport", () => {
  it("produit une sortie non vide", async () => {
    const run = await getRun();
    expect(run().length).toBeGreaterThan(0);
  });

  it("contient les 10 clients", async () => {
    const run = await getRun();
    const out = run();
    for (const id of [
      "C001",
      "C002",
      "C003",
      "C004",
      "C005",
      "C006",
      "C007",
      "C008",
      "C009",
      "C010",
    ]) {
      expect(out).toContain(`(${id})`);
    }
  });

  it("Grand Total = 6824.08 EUR", async () => {
    // Bug \r : tax=0 partout + currencyRate=1 pour tous -> total réduit vs attendu métier
    const run = await getRun();
    expect(run()).toContain("Grand Total: 6824.08 EUR");
  });

  it("Total Tax Collected = 0.00 EUR (bug \r : taxable=false pour tous les produits)", async () => {
    const run = await getRun();
    expect(run()).toContain("Total Tax Collected: 0.00");
  });

  it("les clients sont triés par ID (C001 avant C010)", async () => {
    const run = await getRun();
    const out = run();
    expect(out.indexOf("(C001)")).toBeLessThan(out.indexOf("(C010)"));
  });

  it("écrit output.json avec 10 entrées", async () => {
    let capturedJson = "";
    vi.spyOn(fs, "writeFileSync").mockImplementation(
      (_p: unknown, data: unknown) => {
        capturedJson = String(data);
      },
    );
    const run = await getRun();
    run();
    const parsed = JSON.parse(capturedJson);
    expect(parsed).toHaveLength(10);
  });

  it("output.json contient les bons champs par entrée", async () => {
    let capturedJson = "";
    vi.spyOn(fs, "writeFileSync").mockImplementation(
      (_p: unknown, data: unknown) => {
        capturedJson = String(data);
      },
    );
    const run = await getRun();
    run();
    const parsed = JSON.parse(capturedJson);
    expect(parsed[0]).toMatchObject({
      customer_id: expect.any(String),
      name: expect.any(String),
      total: expect.any(Number),
      currency: expect.any(String),
      loyalty_points: expect.any(Number),
    });
  });

  it("output.json : currency contient \\r (bug)", async () => {
    // Ce test documente le bug : si un jour il passe, le bug \r est corrigé
    let capturedJson = "";
    vi.spyOn(fs, "writeFileSync").mockImplementation(
      (_p: unknown, data: unknown) => {
        capturedJson = String(data);
      },
    );
    const run = await getRun();
    run();
    const parsed = JSON.parse(capturedJson);
    const eurClient = parsed.find((c: any) => c.customer_id === "C001");
    expect(eurClient.currency).toBe("EUR\r");
  });
});

// C001 - Alice Martin

describe("C001 - Alice Martin", () => {
  it("subtotal = 174.92", async () => {
    const run = await getRun();
    expect(customerBlock(run(), "C001")).toContain("Subtotal: 174.92");
  });

  it("volume discount = 17.49 (10%)", async () => {
    const run = await getRun();
    expect(customerBlock(run(), "C001")).toContain("- Volume discount: 17.49");
  });

  it("pas de morning bonus (commandes à 14h et 14h)", async () => {
    const run = await getRun();
    expect(customerBlock(run(), "C001")).not.toContain("Morning bonus");
  });

  it("tax = 0.00 (bug \\r : taxable non détecté)", async () => {
    const run = await getRun();
    expect(customerBlock(run(), "C001")).toContain("Tax: 0.00");
  });

  it("port = 0.00 (subtotal > 50, poids 7.1kg)", async () => {
    const run = await getRun();
    expect(customerBlock(run(), "C001")).toContain(
      "Shipping (ZONE1, 7.1kg): 0.00",
    );
  });

  it("total = 157.43", async () => {
    const run = await getRun();
    expect(customerBlock(run(), "C001")).toContain("Total: 157.43 EUR");
  });

  it("loyalty points = 1", async () => {
    const run = await getRun();
    expect(customerBlock(run(), "C001")).toContain("Loyalty Points: 1");
  });

  it("output.json : total = 157.43", async () => {
    let capturedJson = "";
    vi.spyOn(fs, "writeFileSync").mockImplementation(
      (_p: unknown, data: unknown) => {
        capturedJson = String(data);
      },
    );
    const run = await getRun();
    run();
    const parsed = JSON.parse(capturedJson);
    expect(parsed.find((c: any) => c.customer_id === "C001").total).toBe(
      157.43,
    );
  });
});

// C002 - Bob Durant

describe("C002 - Bob Durant", () => {
  it("subtotal = 1362.66", async () => {
    const run = await getRun();
    expect(customerBlock(run(), "C002")).toContain("Subtotal: 1362.66");
  });

  it("morning bonus = 42.14", async () => {
    const run = await getRun();
    expect(customerBlock(run(), "C002")).toContain("Morning bonus: 42.14");
  });

  it("discount total = 272.53 (affiché avant cap - bug affichage vs calcul)", async () => {
    // Le rapport affiche disc+loyaltyDiscount = 272.53+0 mais applique 200 au calcul
    const run = await getRun();
    expect(customerBlock(run(), "C002")).toContain("Discount: 272.53");
  });

  it("volume discount affiché = 200.00 (après ratio cap)", async () => {
    const run = await getRun();
    expect(customerBlock(run(), "C002")).toContain("- Volume discount: 200.00");
  });

  it("tax = 0.00 (bug \\r)", async () => {
    const run = await getRun();
    expect(customerBlock(run(), "C002")).toContain("Tax: 0.00");
  });

  it("port = 2.05 (poids 28.2kg > 20, livraison gratuite)", async () => {
    const run = await getRun();
    expect(customerBlock(run(), "C002")).toContain(
      "Shipping (ZONE2, 28.2kg): 2.05",
    );
  });

  it("total = 1092.17", async () => {
    const run = await getRun();
    expect(customerBlock(run(), "C002")).toContain("Total: 1092.17 EUR");
  });

  it("output.json : total = 1092.17", async () => {
    let capturedJson = "";
    vi.spyOn(fs, "writeFileSync").mockImplementation(
      (_p: unknown, data: unknown) => {
        capturedJson = String(data);
      },
    );
    const run = await getRun();
    run();
    const parsed = JSON.parse(capturedJson);
    expect(parsed.find((c: any) => c.customer_id === "C002").total).toBe(
      1092.17,
    );
  });
});

// C003 - Charlie Smith

describe("C003 - Charlie Smith", () => {
  it("subtotal = 414.94", async () => {
    const run = await getRun();
    expect(customerBlock(run(), "C003")).toContain("Subtotal: 414.94");
  });

  it("port = 0.50 (poids 22kg > 20)", async () => {
    const run = await getRun();
    expect(customerBlock(run(), "C003")).toContain(
      "Shipping (ZONE3, 22.0kg): 0.50",
    );
  });

  it("total = 373.95 (bug \r : pas de conversion USD)", async () => {
    const run = await getRun();
    expect(customerBlock(run(), "C003")).toContain("Total: 373.95 USD");
  });

  it("output.json : total = 373.95", async () => {
    let capturedJson = "";
    vi.spyOn(fs, "writeFileSync").mockImplementation(
      (_p: unknown, data: unknown) => {
        capturedJson = String(data);
      },
    );
    const run = await getRun();
    run();
    const parsed = JSON.parse(capturedJson);
    expect(parsed.find((c: any) => c.customer_id === "C003").total).toBe(
      373.95,
    );
  });
});

// C004 - Diana Prince

describe("C004 - Diana Prince", () => {
  it("subtotal = 2276.09", async () => {
    const run = await getRun();
    expect(customerBlock(run(), "C004")).toContain("Subtotal: 2276.09");
  });

  it("discount affiché = 477.98 (avant cap, avec bonus weekend)", async () => {
    const run = await getRun();
    expect(customerBlock(run(), "C004")).toContain("Discount: 477.98");
  });

  it("volume discount affiché = 200.00 (après ratio cap)", async () => {
    const run = await getRun();
    expect(customerBlock(run(), "C004")).toContain("- Volume discount: 200.00");
  });

  it("total = 1798.11", async () => {
    const run = await getRun();
    expect(customerBlock(run(), "C004")).toContain("Total: 1798.11 EUR");
  });

  it("output.json : total = 1798.11", async () => {
    let capturedJson = "";
    vi.spyOn(fs, "writeFileSync").mockImplementation(
      (_p: unknown, data: unknown) => {
        capturedJson = String(data);
      },
    );
    const run = await getRun();
    run();
    const parsed = JSON.parse(capturedJson);
    expect(parsed.find((c: any) => c.customer_id === "C004").total).toBe(
      1798.11,
    );
  });
});

// C005 - Eve Torres

describe("C005 - Eve Torres", () => {
  it("subtotal = 103.74", async () => {
    const run = await getRun();
    expect(customerBlock(run(), "C005")).toContain("Subtotal: 103.74");
  });

  it("morning bonus = 3.21", async () => {
    const run = await getRun();
    expect(customerBlock(run(), "C005")).toContain("Morning bonus: 3.21");
  });

  it("volume discount = 10.89 (10% × 1.05 weekend)", async () => {
    const run = await getRun();
    expect(customerBlock(run(), "C005")).toContain("- Volume discount: 10.89");
  });

  it("total = 92.85 (bug \r : pas de conversion GBP)", async () => {
    const run = await getRun();
    expect(customerBlock(run(), "C005")).toContain("Total: 92.85 GBP");
  });

  it("output.json : total = 92.85", async () => {
    let capturedJson = "";
    vi.spyOn(fs, "writeFileSync").mockImplementation(
      (_p: unknown, data: unknown) => {
        capturedJson = String(data);
      },
    );
    const run = await getRun();
    run();
    const parsed = JSON.parse(capturedJson);
    expect(parsed.find((c: any) => c.customer_id === "C005").total).toBe(92.85);
  });
});

// C006 - Frank Castle

describe("C006 - Frank Castle", () => {
  it("subtotal = 179.50", async () => {
    const run = await getRun();
    expect(customerBlock(run(), "C006")).toContain("Subtotal: 179.50");
  });

  it("volume discount = 17.95 (10%)", async () => {
    const run = await getRun();
    expect(customerBlock(run(), "C006")).toContain("- Volume discount: 17.95");
  });

  it("total = 161.55", async () => {
    const run = await getRun();
    expect(customerBlock(run(), "C006")).toContain("Total: 161.55 EUR");
  });
});

// C007 - Grace Lee

describe("C007 - Grace Lee", () => {
  it("subtotal = 2997.00", async () => {
    const run = await getRun();
    expect(customerBlock(run(), "C007")).toContain("Subtotal: 2997.00");
  });

  it("discount affiché = 599.40 (avant cap)", async () => {
    const run = await getRun();
    expect(customerBlock(run(), "C007")).toContain("Discount: 599.40");
  });

  it("volume discount affiché = 200.00 (après ratio)", async () => {
    const run = await getRun();
    expect(customerBlock(run(), "C007")).toContain("- Volume discount: 200.00");
  });

  it("port = 0.00 (subtotal > 50, poids 11.5kg ≤ 20)", async () => {
    const run = await getRun();
    expect(customerBlock(run(), "C007")).toContain(
      "Shipping (ZONE4, 11.5kg): 0.00",
    );
  });

  it("total = 2397.60", async () => {
    const run = await getRun();
    expect(customerBlock(run(), "C007")).toContain("Total: 2397.60 EUR");
  });

  it("output.json : total = 2397.6", async () => {
    let capturedJson = "";
    vi.spyOn(fs, "writeFileSync").mockImplementation(
      (_p: unknown, data: unknown) => {
        capturedJson = String(data);
      },
    );
    const run = await getRun();
    run();
    const parsed = JSON.parse(capturedJson);
    expect(parsed.find((c: any) => c.customer_id === "C007").total).toBe(
      2397.6,
    );
  });
});

// C008 - Henry Wong

describe("C008 - Henry Wong (seul produit non taxable, mais bug \r )", () => {
  it("subtotal = 64.95", async () => {
    const run = await getRun();
    expect(customerBlock(run(), "C008")).toContain("Subtotal: 64.95");
  });

  it("volume discount = 3.25 (5%, palier 50€)", async () => {
    const run = await getRun();
    expect(customerBlock(run(), "C008")).toContain("- Volume discount: 3.25");
  });

  it("tax = 0.00", async () => {
    const run = await getRun();
    expect(customerBlock(run(), "C008")).toContain("Tax: 0.00");
  });

  it("total = 61.70", async () => {
    const run = await getRun();
    expect(customerBlock(run(), "C008")).toContain("Total: 61.70 EUR");
  });

  it("loyalty points = 0", async () => {
    const run = await getRun();
    expect(customerBlock(run(), "C008")).toContain("Loyalty Points: 0");
  });
});

// C009 - Iris West

describe("C009 - Iris West", () => {
  it("subtotal = 324.93", async () => {
    const run = await getRun();
    expect(customerBlock(run(), "C009")).toContain("Subtotal: 324.93");
  });

  it("morning bonus = 10.05", async () => {
    const run = await getRun();
    expect(customerBlock(run(), "C009")).toContain("Morning bonus: 10.05");
  });

  it("port = 5.00 (poids 40kg > 20)", async () => {
    const run = await getRun();
    expect(customerBlock(run(), "C009")).toContain(
      "Shipping (ZONE2, 40.0kg): 5.00",
    );
  });

  it("total = 297.44", async () => {
    const run = await getRun();
    expect(customerBlock(run(), "C009")).toContain("Total: 297.44 EUR");
  });

  it("output.json : total = 297.44", async () => {
    let capturedJson = "";
    vi.spyOn(fs, "writeFileSync").mockImplementation(
      (_p: unknown, data: unknown) => {
        capturedJson = String(data);
      },
    );
    const run = await getRun();
    run();
    const parsed = JSON.parse(capturedJson);
    expect(parsed.find((c: any) => c.customer_id === "C009").total).toBe(
      297.44,
    );
  });
});

// C010 - Jack Ryan

describe("C010 - Jack Ryan", () => {
  it("subtotal = 434.75", async () => {
    const run = await getRun();
    expect(customerBlock(run(), "C010")).toContain("Subtotal: 434.75");
  });

  it("volume discount = 43.48 (10%)", async () => {
    const run = await getRun();
    expect(customerBlock(run(), "C010")).toContain("- Volume discount: 43.48");
  });

  it("total = 391.28 (bug \r : pas de conversion USD)", async () => {
    const run = await getRun();
    expect(customerBlock(run(), "C010")).toContain("Total: 391.28 USD");
  });

  it("output.json : total = 391.28", async () => {
    let capturedJson = "";
    vi.spyOn(fs, "writeFileSync").mockImplementation(
      (_p: unknown, data: unknown) => {
        capturedJson = String(data);
      },
    );
    const run = await getRun();
    run();
    const parsed = JSON.parse(capturedJson);
    expect(parsed.find((c: any) => c.customer_id === "C010").total).toBe(
      391.28,
    );
  });
});


