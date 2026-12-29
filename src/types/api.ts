/**
 * สิทธิ์ผู้ใช้ — เทียบกับ RoleID ของระบบเดิม
 * 1 ร้านยา · 2 ผู้ตรวจ · 3 Admin สรร. · 4–6 สสจ. · 9 Super Admin
 */
export type UserRole =
  'pharmacy' | 'assessor' | 'admin' | 'ppho' | 'superadmin';

export interface User {
  id: number;
  name: string;
  username: string;
  email: string;
  role: UserRole;
  /** หน่วยงาน หรือชื่อร้าน */
  org: string;
  /** ร้านที่ผูกกับบัญชี (role ร้านยา) */
  pharmacyId?: number;
  /** จังหวัดที่รับผิดชอบ (role สสจ.) */
  province?: string;
}

export interface LoginResponse {
  success: boolean;
  user?: User;
  token?: string;
  error?: string;
}

/**
 * สถานะคำขอ — ระบบเดิมเก็บในตาราง AssessmentStatus
 * ประกอบจากคู่มือ Admin ต้องยืนยันกับ DB จริงก่อนเริ่ม F2
 */
export type RequestStatus =
  | 'submitted'
  | 'doc_review'
  | 'need_docs'
  | 'assigned'
  | 'assessed'
  | 'committee'
  | 'approved'
  | 'rejected'
  | 'cancelled';

/** สถานะใบรับรอง: N ยังไม่ได้รับรอง · A รับรองแล้ว · E หมดอายุ · X ถูกยกเลิก */
export type CertStatus = 'N' | 'A' | 'E' | 'X';

export interface Pharmacist {
  name: string;
  license: string;
  role: string;
  hours: string;
  /** พาธรูปเภสัชกร (optional) */
  photo?: string;
}

export interface PharmacyPhotos {
  /** รูปหน้าร้านมุมกว้าง */
  wide?: string;
  /** รูปหน้าร้านมุมใกล้ */
  closeup?: string;
}

export interface Pharmacy {
  id: number;
  name: string;
  /** เลขที่ใบอนุญาตขายยา ขย.5 */
  licenseNo: string;
  /** เลขที่ใบรับรองร้านยาคุณภาพ */
  qualityNo?: string;
  type: string;
  address: string;
  province: string;
  licensee: string;
  phone: string;
  certStatus: CertStatus;
  certIssued?: string;
  certExpires?: string;
  /** เวลาทำการ เช่น 'ทุกวัน 08:00–21:00' */
  hours: string;
  /** รูปหน้าร้าน (optional) */
  photos?: PharmacyPhotos;
  pharmacists: Pharmacist[];
}

export interface RequestType {
  id: number;
  code: 'NEW' | 'REN' | 'CHG';
  label: string;
  /** คำอธิบายสั้นใต้ตัวเลือก */
  hint: string;
  /** เอกสารที่ต้องแนบ */
  docs: string[];
}

/** ความเกี่ยวข้องกับร้านยา (ddlRequesterType ของระบบเดิม) */
export type ApplicantRelation = 1 | 2 | 3 | 9;

export interface Applicant {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  lineId: string;
  relation: ApplicantRelation | null;
  /** ใช้เมื่อ relation = 9 (อื่น ๆ) */
  relationOther: string;
}

export interface RequestDoc {
  /** ชื่อไฟล์ */
  name: string;
  /** ประเภทเอกสาร ตรงกับรายการใน RequestType.docs */
  type: string;
  uploadedAt: string;
}

export interface RequestMessage {
  from: string;
  at: string;
  text: string;
  status?: RequestStatus;
  /** รายการนี้มาจาก "เปลี่ยนสถานะอื่น" (แก้สถานะ) */
  override?: boolean;
}

export interface AccRequest {
  id: string;
  no: string;
  pharmacyId: number;
  typeIds: number[];
  /** ประเภท 5: 1 บุคคล→บุคคล · 2 บุคคล→นิติบุคคล */
  changeMode?: 1 | 2;
  submittedAt: string;
  status: RequestStatus;
  applicant: Applicant;
  docs: RequestDoc[];
  messages: RequestMessage[];
  /** ผู้ตรวจประเมินที่ได้รับมอบหมาย (Assessor.id) */
  assessorIds: number[];
  /** หลักฐานการโอนเงิน */
  payments: Payment[];
  /** คะแนน GPP เป็นเปอร์เซ็นต์ (มีหลังประเมิน) */
  gppScore?: number;
  /** นัดตรวจประเมิน — ครั้งแรกกำหนดตอนมอบหมาย ตรวจซ้ำได้ภายหลัง */
  visits?: Visit[];
  /** โน้ตจาก admin ถึงผู้ตรวจ — ร้านไม่เห็น */
  assignNote?: string;
  /** ผลตรวจประเมิน GPP ที่ผู้ตรวจส่งแล้ว */
  assessment?: GppAssessment;
  /** ร้านประเมินตนเอง (ก่อนมอบหมายผู้ตรวจ) */
  selfAssessment?: GppAssessment;
  /** ใบรับรองที่ออกเมื่อผ่านคณะกรรมการ */
  cert?: Certificate;
}

export interface Certificate {
  /** เลขรับรอง เช่น QP-2569-0001 */
  no: string;
  issued: string;
  expires: string;
}

export type VisitMethod = 'onsite' | 'online' | 'hybrid';

export interface GppItem {
  /** เลขข้อ เช่น '1.1' */
  id: string;
  text: string;
  /** ค่าถ่วงน้ำหนัก — คะแนนข้อ = ระดับ × น้ำหนัก */
  weight: number;
  /** ระดับที่เลือกได้ เช่น [0, 2] หรือ [0, 1, 2] */
  levels: number[];
  /** มีตัวเลือก "ไม่มี" — ข้อนี้ไม่นับคะแนนเต็ม */
  canNa?: boolean;
  /** Critical Defect */
  critical?: boolean;
}

export interface GppSection {
  id: number;
  title: string;
  items: GppItem[];
}

export type AssessFileKind = 'image' | 'pdf';

export interface GppFile {
  name: string;
  kind: AssessFileKind;
  /** data URL ของภาพย่อขนาดเล็ก (ด้านยาวไม่เกิน 240px) สำหรับแสดงตัวอย่าง */
  preview?: string;
}

export interface GppAnswer {
  /** ระดับที่เลือก, 'na' = ไม่มี, ไม่มีค่า = ยังไม่ประเมิน (กรอกหมายเหตุ/ไฟล์ไว้ก่อนได้) */
  level?: number | 'na';
  remark?: string;
  /** ไฟล์หลักฐาน รูปภาพและ PDF รวมกันสูงสุด 4 ไฟล์ */
  files?: GppFile[];
}

export interface GppAssessment {
  /** เลขข้อ → คำตอบ */
  answers: Record<string, GppAnswer>;
  /** ข้อเสนอแนะ — ร้านยาเห็น */
  summary: string;
  /** บันทึกภายใน — เฉพาะเจ้าหน้าที่และผู้ตรวจ */
  internalNote: string;
  by?: string;
  at?: string;
}

/** ร่างคำขอระหว่างกรอก stepper (เก็บใน sessionStorage) */
export interface RequestDraft {
  typeIds: number[];
  changeMode: 1 | 2;
  applicant: Applicant;
  /** ประเภทเอกสาร → ชื่อไฟล์ */
  docs: Record<string, string>;
  pledged: boolean;
}

/** ข้อมูลลงทะเบียนร้านยาใหม่ */
export interface Registration {
  licenseNo: string;
  name: string;
  address: string;
  province: string;
  licensee: string;
  /** ผู้มีหน้าที่ปฏิบัติการ */
  operator: string;
  /** เลขใบประกอบวิชาชีพของผู้มีหน้าที่ปฏิบัติการ */
  operatorLicense: string;
  phone: string;
  email: string;
}

/** action ที่ทำกับคำขอได้ — ตารางสิทธิ์อยู่ที่ lib/requestRules.ts */
export type RequestAction =
  | 'start_review'
  | 'request_docs'
  | 'assign'
  | 'resubmit_docs'
  | 'submit_assessment'
  | 'to_committee'
  | 'approve'
  | 'reject'
  | 'reply'
  | 'cancel'
  | 'override';

export interface Payment {
  amount: number;
  fileName: string;
  paidAt: string;
}

export interface Assessor {
  id: number;
  name: string;
  /** จังหวัดที่ผู้ตรวจอยู่ — ใช้เตือนไม่ให้ตรวจร้านจังหวัดตัวเอง */
  province?: string;
}

/** นัดตรวจหนึ่งครั้ง — รูปแบบตรวจแยกต่อผู้ตรวจ (Assessor.id → วิธี) */
export interface Visit {
  date: string;
  methods: Record<number, VisitMethod>;
}

/** ข้อมูลที่ action ต้องใช้ — แต่ละ action ใช้เฉพาะบางช่อง */
export interface ActionInput {
  message?: string;
  assessorIds?: number[];
  newDocs?: RequestDoc[];
  status?: RequestStatus;
  assessment?: GppAssessment;
  /** นัดตรวจ (assign) */
  visit?: Visit;
  /** โน้ตถึงผู้ตรวจ (assign) */
  note?: string;
  /** คำนวณจาก assessment ที่ lib/api.ts ก่อนส่งเข้า applyAction */
  gppScore?: number;
  /** วันที่ใบรับรอง (approve) — เลขรับรองออกที่ lib/api.ts */
  cert?: Certificate;
}

/** ผลของ action: คำขอชุดใหม่ หรือ error พร้อมช่องที่ผิด */
export type ActionResult =
  { request: AccRequest } | { error: string; field?: keyof ActionInput };
