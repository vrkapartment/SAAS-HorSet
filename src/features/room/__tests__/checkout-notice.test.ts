import { describe, expect, it } from "vitest"
import { isCheckoutNoticeCycle, isValidDateString, todayInThailand } from "@/features/room/utils"

describe("isCheckoutNoticeCycle", () => {
  const room = { status: "Pending_Refund", checkoutDate: "2026-10-20" }

  it("รอบก่อนแจ้งย้ายออก → ไม่ขึ้นแถบ ดู/จดมิเตอร์ได้ตามปกติ", () => {
    expect(isCheckoutNoticeCycle(room, "2026-09")).toBe(false)
    expect(isCheckoutNoticeCycle(room, "2025-12")).toBe(false)
  })

  it("รอบที่แจ้งย้ายออกและหลังจากนั้น → ขึ้นแถบ", () => {
    expect(isCheckoutNoticeCycle(room, "2026-10")).toBe(true)
    expect(isCheckoutNoticeCycle(room, "2026-11")).toBe(true)
  })

  it("ห้องที่ไม่ได้แจ้งย้ายออก → ไม่ขึ้นแถบ", () => {
    expect(isCheckoutNoticeCycle({ status: "occupied", checkoutDate: null }, "2026-10")).toBe(false)
  })

  it("ไม่มีวันย้ายออก (ข้อมูลเก่า) → ขึ้นทุกรอบเหมือนเดิม", () => {
    expect(isCheckoutNoticeCycle({ status: "Pending_Refund", checkoutDate: null }, "2026-01")).toBe(true)
  })
})

describe("แจ้งย้ายออกล่วงหน้า", () => {
  it("เดือนเดียวกัน (ห้อง 121: แจ้ง 22 ธ.ค. ออก 26 ธ.ค.) → งดบิล ธ.ค.", () => {
    expect(isCheckoutNoticeCycle({ status: "Pending_Refund", checkoutDate: "2026-12-26" }, "2026-12")).toBe(true)
  })

  it("ข้ามปี → ธ.ค. ยังออกบิลได้ งดตั้งแต่ ม.ค.", () => {
    const room = { status: "Pending_Refund", checkoutDate: "2027-01-20" }
    expect(isCheckoutNoticeCycle(room, "2026-12")).toBe(false)
    expect(isCheckoutNoticeCycle(room, "2027-01")).toBe(true)
  })
})

describe("วันที่", () => {
  it("ใช้วันตามเวลาไทย ไม่ใช่ UTC", () => {
    expect(todayInThailand(new Date("2026-12-31T18:00:00Z"))).toBe("2027-01-01")
    expect(todayInThailand(new Date("2026-12-31T16:59:00Z"))).toBe("2026-12-31")
  })

  it("ปฏิเสธวันที่ไม่มีจริงและปีที่ยังพิมพ์ไม่ครบ", () => {
    expect(isValidDateString("2026-12-26")).toBe(true)
    expect(isValidDateString("2026-02-30")).toBe(false)
    expect(isValidDateString("0002-12-26")).toBe(false)
    expect(isValidDateString("")).toBe(false)
  })
})
