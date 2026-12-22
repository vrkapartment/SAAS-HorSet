import { describe, expect, it } from "vitest"
import { isMissingMoveOutColumn, isRegularBillingBlocked, isValidDateString, todayInThailand } from "../move-out"

describe("isRegularBillingBlocked", () => {
  it("แจ้งล่วงหน้าในเดือนเดียวกัน (ห้อง 121: แจ้ง 22 ธ.ค. ออก 26 ธ.ค.) → งดบิล ธ.ค.", () => {
    expect(isRegularBillingBlocked("Pending_Refund", "2026-12-26", "2026-12")).toBe(true)
  })

  it("แจ้งข้ามเดือน/ข้ามปี → เดือนก่อนย้ายออกยังออกบิลได้ งดตั้งแต่เดือนที่ย้าย", () => {
    expect(isRegularBillingBlocked("Pending_Refund", "2027-01-20", "2026-12")).toBe(false)
    expect(isRegularBillingBlocked("Pending_Refund", "2027-01-20", "2027-01")).toBe(true)
    expect(isRegularBillingBlocked("Pending_Refund", "2027-01-20", "2027-02")).toBe(true)
  })

  it("ห้องที่แจ้งไว้ก่อนมีวันย้ายออก → งดทุกรอบเหมือนเดิม", () => {
    expect(isRegularBillingBlocked("Pending_Refund", null, "2026-12")).toBe(true)
  })

  it("ห้องที่ยกเลิกการแจ้งแล้ว แม้วันที่ค้างอยู่ → ออกบิลได้", () => {
    expect(isRegularBillingBlocked("occupied", "2026-12-26", "2026-12")).toBe(false)
  })
})

describe("วันที่", () => {
  it("ใช้วันตามเวลาไทย ไม่ใช่ UTC", () => {
    expect(todayInThailand(new Date("2026-12-31T18:00:00Z"))).toBe("2027-01-01")
    expect(todayInThailand(new Date("2026-12-31T16:59:00Z"))).toBe("2026-12-31")
  })

  it("ปฏิเสธวันที่ไม่มีจริงและวันที่พิมพ์ค้าง", () => {
    expect(isValidDateString("2026-12-26")).toBe(true)
    expect(isValidDateString("2026-02-30")).toBe(false)
    expect(isValidDateString("0002-12-26")).toBe(false)
    expect(isValidDateString("")).toBe(false)
  })
})

describe("isMissingMoveOutColumn", () => {
  it("จับเฉพาะ error ที่คอลัมน์ move_out_date ยังไม่มี", () => {
    expect(isMissingMoveOutColumn({ code: "PGRST204", message: "Could not find the 'move_out_date' column" })).toBe(true)
    expect(isMissingMoveOutColumn({ code: "42501", message: "permission denied" })).toBe(false)
    expect(isMissingMoveOutColumn(null)).toBe(false)
  })
})
