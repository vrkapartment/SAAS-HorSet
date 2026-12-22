import type { SupabaseClient } from "@supabase/supabase-js"

/**
 * กติกาของห้องที่ "แจ้งย้ายออกแล้ว" (rooms.status = Pending_Refund) — ใช้ร่วมกันทั้งหน้าจอและ server
 *
 * แจ้งย้ายออกเมื่อไหร่ ห้องเข้าคิวรอคืนเงินประกันทันที ไม่ว่าวันย้ายออกจะเป็นวันนี้หรือล่วงหน้า
 * วันย้ายออกเก็บที่ tenants.move_out_date แยกจาก lease_end เพราะ lease_end ใช้ตัดสินว่า
 * ผู้เช่าอยู่ครบสัญญาหรือไม่ (ริบเงินประกัน) ถ้าเขียนทับ คนที่ออกก่อนกำหนดจะกลายเป็นครบสัญญา
 */

/** วันนี้ตามเวลาไทย (YYYY-MM-DD) — toISOString() เฉย ๆ จะได้เมื่อวานในช่วงก่อน 7 โมงเช้า */
export function todayInThailand(now: Date = new Date()): string {
  return new Date(now.getTime() + 7 * 60 * 60 * 1000).toISOString().slice(0, 10)
}

/** วันที่รูปแบบ YYYY-MM-DD ที่มีอยู่จริงในปฏิทิน */
export function isValidDateString(value: string): boolean {
  if (!/^2\d{3}-\d{2}-\d{2}$/.test(value)) return false
  const parsed = new Date(`${value}T00:00:00Z`)
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value
}

/**
 * ห้องนี้ต้องงดออกบิลปกติในรอบนี้หรือไม่
 *
 * งดตั้งแต่ "เดือนที่ย้ายออก" เป็นต้นไป เพราะค่าเช่าและค่าน้ำ-ไฟเดือนนั้นหักจากเงินประกัน
 * เดือนก่อนหน้ายังต้องออกบิลได้ (แจ้ง ธ.ค. ออกปลาย ม.ค. → บิล ธ.ค. ยังต้องเก็บ)
 *
 * ไม่รู้วันย้ายออก (แจ้งไว้ก่อนมีคอลัมน์นี้) → งดทุกรอบเหมือนพฤติกรรมเดิม
 */
export function isRegularBillingBlocked(
  roomStatus: string | null | undefined,
  moveOutDate: string | null | undefined,
  billingCycle: string
): boolean {
  if (roomStatus !== "Pending_Refund") return false
  if (!moveOutDate) return true
  return billingCycle >= moveOutDate.slice(0, 7)
}

/** error ว่ายังไม่มีคอลัมน์ move_out_date (ยังไม่ได้รัน database_patch_add_tenant_move_out_date.sql) */
export function isMissingMoveOutColumn(error: { code?: string; message?: string } | null): boolean {
  if (!error) return false
  return (error.code === "42703" || error.code === "PGRST204") && !!error.message?.includes("move_out_date")
}

export type MoveOutRow = { id: string; room_id: string | null; move_out_date: string }

/**
 * ผู้เช่าที่แจ้งย้ายออกไว้ใน workspace
 *
 * อ่านแยกจาก query หลักโดยเจตนา: ถ้ายังไม่ได้รัน patch จะได้ลิสต์ว่างแล้วใช้พฤติกรรมเดิม
 * ไม่ทำให้หน้าห้องพักและหน้าบิลพังทั้งหน้า
 */
export async function fetchMoveOutRows(supabase: SupabaseClient, workspaceId: string): Promise<MoveOutRow[]> {
  const { data, error } = await supabase
    .from("tenants")
    .select("id, room_id, move_out_date")
    .eq("workspace_id", workspaceId)
    .not("move_out_date", "is", null)
  if (error) {
    console.warn("[fetchMoveOutRows] อ่านวันย้ายออกไม่ได้ (งดบิลทุกรอบของห้องที่แจ้งย้ายออก):", error.message)
    return []
  }
  return (data ?? []) as MoveOutRow[]
}
