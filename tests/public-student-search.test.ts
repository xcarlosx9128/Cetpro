import assert from "node:assert/strict";
import { test, type TestContext } from "node:test";

import { prisma } from "../src/lib/prisma";
import { searchPublicStudents } from "../src/lib/public-student-search";

function mockSearch(t: TestContext, result: () => Promise<unknown[]>) {
  const original = prisma.estudiante.findMany;
  prisma.estudiante.findMany = result as typeof original;
  t.after(() => { prisma.estudiante.findMany = original; });
}

test("un DNI sin registros devuelve un resultado vacío, no un error", async (t) => {
  mockSearch(t, async () => []);

  assert.deepEqual(await searchPublicStudents("00000000"), {
    status: "success",
    estudiantes: []
  });
});

test("una falla de consulta se distingue de un estudiante inexistente", async (t) => {
  mockSearch(t, async () => {
    throw new Error("Database unavailable");
  });
  const log = t.mock.method(console, "error", () => {});

  assert.deepEqual(await searchPublicStudents("00000000"), { status: "unavailable" });
  assert.equal(log.mock.callCount(), 1);
  assert.ok(!JSON.stringify(log.mock.calls[0].arguments).includes("00000000"));
});

test("un estudiante sin documentos conserva su registro en la búsqueda", async (t) => {
  const estudiante = { id: "test-student", documentos: [] };
  mockSearch(t, async () => [estudiante]);

  const result = await searchPublicStudents("00000000");
  assert.equal(result.status, "success");
  if (result.status === "success") assert.deepEqual(result.estudiantes, [estudiante]);
});
