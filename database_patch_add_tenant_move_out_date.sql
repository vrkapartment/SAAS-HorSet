-- Patch: add_tenant_move_out_date
-- วันที่: 2026-12-22
--
-- =========================================================================
-- ทำไมต้องมี patch นี้
-- =========================================================================
-- เดิมการแจ้งย้ายออกล่วงหน้าไม่มีที่เก็บ "วันย้ายออก" จึงเขียนทับ tenants.lease_end แทน ผลคือ
--   1. ห้องไม่เข้าคิวรอคืนเงินประกัน และยังออกบิลเต็มเดือนได้
--   2. วันสิ้นสุดสัญญาจริงหาย ระบบจึงมองว่าผู้เช่าที่ออกก่อนกำหนด "อยู่ครบสัญญา"
--      แล้วคืนเงินประกันแทนที่จะริบ
--
-- RLS: ไม่ต้องเพิ่ม policy — เป็นคอลัมน์ใหม่ในตาราง tenants ซึ่งมี policy ครบอยู่แล้ว
--      (admin/staff แก้ได้เฉพาะหอ/อาคารของตัวเอง ผู้เช่าอ่านได้เฉพาะแถวของตัวเอง)
--
-- ⚠️ เพิ่มคอลัมน์อย่างเดียว ไม่แตะข้อมูลเดิม ปลอดภัยที่จะรันซ้ำได้ (if not exists)
--
-- วิธีใช้: คัดลอกทั้งไฟล์ไปรันใน Supabase SQL Editor
-- https://supabase.com/dashboard/project/qumimpfrebffooagpqgt/sql/new

alter table public.tenants
  add column if not exists move_out_date date;

comment on column public.tenants.move_out_date is
  'วันที่ย้ายออกตามที่แจ้งไว้ (null = ไม่ได้แจ้ง) — แยกจาก lease_end ที่เป็นวันสิ้นสุดสัญญาจริง';

-- ให้ API (PostgREST) เห็นคอลัมน์ใหม่ทันที
notify pgrst, 'reload schema';

-- ตรวจผลหลังรัน:
--   select column_name, data_type from information_schema.columns
--   where table_schema = 'public' and table_name = 'tenants' and column_name = 'move_out_date';
