import test from "node:test";
import assert from "node:assert/strict";
import {
  boardingInput,
  boardingTarget,
  cancelInput,
  cancelMessage,
  cancelResultSchema,
} from "./passenger-ops";

const proof = "A".repeat(43);

test("boardingTarget sends the QR URL as is and a typed code upper-cased", () => {
  const url = `https://api.x.vn/api/v1/tickets/PNAB12CD/verify?proof=${proof}`;
  assert.deepEqual(boardingTarget(` ${url} `), { qr: url });
  assert.deepEqual(boardingTarget("pnab12cd"), { bookingCode: "PNAB12CD" });
  assert.equal(boardingTarget(""), null);
  assert.equal(boardingTarget("PN-12"), null);
  assert.equal(boardingTarget("https://evil.example/x"), null);
});

test("boardingInput needs exactly one of qr or bookingCode", () => {
  assert.ok(boardingInput.safeParse({ bookingCode: "pnab12cd" }).success);
  assert.equal(
    boardingInput.parse({ bookingCode: "pnab12cd" }).bookingCode,
    "PNAB12CD",
  );
  assert.ok(!boardingInput.safeParse({}).success);
  assert.ok(
    !boardingInput.safeParse({ bookingCode: "PNAB12CD", qr: "x" }).success,
  );
  assert.ok(
    !boardingInput.safeParse({ bookingCode: "PNAB12CD", extra: 1 }).success,
  );
});

test("cancelInput requires a 3–300 character reason", () => {
  assert.ok(!cancelInput.safeParse({ reason: " ab " }).success);
  assert.ok(!cancelInput.safeParse({ reason: "x".repeat(301) }).success);
  assert.deepEqual(cancelInput.parse({ reason: " Khách bận " }), {
    reason: "Khách bận",
    notifyCustomer: true,
  });
});

test("cancelMessage names open ADJUST refunds left on the booking (F84)", () => {
  const refund = {
    id: "r1",
    kind: "CANCEL" as const,
    bookingCode: "PNAB12",
    amount: 100_000,
    reason: "x",
    status: "OPEN" as const,
    createdAt: "2027-01-01T00:00:00.000Z",
    createdBy: null,
    resolvedAt: null,
    resolvedBy: null,
    resolveNote: null,
    contactName: "A",
    contactPhone: "0900000000",
    contactErased: false,
  };
  const adjust = {
    ...refund,
    id: "r2",
    kind: "ADJUST" as const,
    amount: 20_000,
  };
  const base = {
    booking: { code: "PNAB12", status: "CANCELLED", paidAmount: 100_000 },
    refund,
    alreadyCancelled: false,
  };
  const plain = cancelMessage(cancelResultSchema.parse(base));
  assert.match(plain, /^Đã hủy đơn PNAB12\. Tạo khoản cần hoàn 100\.000/);
  assert.doesNotMatch(plain, /điều chỉnh/);
  const withAdjust = cancelMessage(
    cancelResultSchema.parse({
      ...base,
      otherRefunds: [adjust, { ...adjust, id: "r3", status: "REFUNDED" }],
    }),
  );
  assert.match(
    withAdjust,
    /Đơn còn 1 khoản điều chỉnh chưa hoàn, tổng 20\.000/,
  );
  assert.match(
    cancelMessage(
      cancelResultSchema.parse({
        ...base,
        alreadyCancelled: true,
        otherRefunds: [adjust],
      }),
    ),
    /^Đơn PNAB12 đã được hủy trước đó\. Đơn còn 1 khoản/,
  );
});
