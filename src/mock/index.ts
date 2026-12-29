// ข้อมูลสมมติของ PoC — ข้อมูลที่จะมาจาก backend ให้อ่านผ่าน lib/api.ts
import type {
  AccRequest,
  Applicant,
  Assessor,
  ApplicantRelation,
  Pharmacy,
  User,
  UserRole,
} from '@/types/api';

export const roleLabels: Record<UserRole, string> = {
  pharmacy: 'ร้านยา',
  assessor: 'ผู้ตรวจประเมิน',
  admin: 'Admin สรร.',
  ppho: 'สสจ.',
  superadmin: 'Super Admin',
};

/** ป้ายสำหรับตัวเลือกบัญชีทดลอง — แยกบัญชีร้านยาที่มีหลายร้านด้วย username */
export const userDemoLabel = (u: User) =>
  u.role === 'pharmacy'
    ? `${roleLabels[u.role]} (${u.username})`
    : roleLabels[u.role];

/** บัญชีทดลอง (รวมร้านยาหลายขนาดสำหรับสาธิต) */
export const users: User[] = [
  {
    id: 1,
    name: 'ภก.สมชาย ใจดี',
    username: 'pharm001',
    email: 'somchai@example.com',
    role: 'pharmacy',
    org: 'ร้านยาสุขภาพดี สาขาบางนา',
    pharmacyId: 1,
  },
  {
    id: 2,
    name: 'ภญ.วรรณา ตรวจไว',
    username: 'assessor01',
    email: 'wanna@example.com',
    role: 'assessor',
    org: 'ผู้ตรวจประเมิน',
  },
  {
    id: 3,
    name: 'พิมพ์ใจ บริหาร',
    username: 'admin01',
    email: 'pimjai@example.com',
    role: 'admin',
    org: 'สำนักงานรับรองร้านยาคุณภาพ',
  },
  {
    id: 4,
    name: 'ภก.ประเสริฐ ประจำจังหวัด',
    username: 'ppho-cm',
    email: 'prasert@example.com',
    role: 'ppho',
    org: 'สสจ.เชียงใหม่',
    province: 'เชียงใหม่',
  },
  {
    id: 5,
    name: 'ผู้ดูแลระบบ',
    username: 'superadmin',
    email: 'super@example.com',
    role: 'superadmin',
    org: 'สำนักงานรับรองร้านยาคุณภาพ',
  },
  {
    id: 6,
    name: 'ภญ.อรุณี มีสุข',
    username: 'pharm002',
    email: 'arunee@example.com',
    role: 'pharmacy',
    org: 'ร้านยาเภสัชรักษ์',
    pharmacyId: 2,
  },
  {
    id: 7,
    name: 'ภญ.กนกวรรณ ใจเย็น',
    username: 'pharm006',
    email: 'kanokwan@example.com',
    role: 'pharmacy',
    org: 'ร้านยาฟาร์มาแคร์ เซ็นทรัล',
    pharmacyId: 6,
  },
];

/** ร้านยาตัวอย่าง — id 1 ผูกกับบัญชี pharm001 */
export const pharmacies: Pharmacy[] = [
  {
    id: 1,
    name: 'ร้านยาสุขภาพดี สาขาบางนา',
    licenseNo: 'กท.101/2560',
    qualityNo: 'QP-2566-0101',
    type: 'ร้านยาเครือข่าย (Chain)',
    address: '12/3 ถ.บางนา-ตราด แขวงบางนา เขตบางนา',
    province: 'กรุงเทพมหานคร',
    licensee: 'บริษัท สุขภาพดี จำกัด',
    phone: '02-000-1001',
    certStatus: 'A',
    certIssued: '2023-12-31',
    certExpires: '2026-12-31',
    hours: 'ทุกวัน 08:00–21:00',
    photos: {
      wide: '/mock/shop-wide.svg',
      closeup: '/mock/shop-closeup.svg',
    },
    pharmacists: [
      {
        name: 'ภก.สมชาย ใจดี',
        license: 'ภ.12345',
        role: 'ผู้มีหน้าที่ปฏิบัติการ',
        hours: '08:00–17:00',
        photo: '/mock/pharmacist-1.svg',
      },
      {
        name: 'ภญ.ศิริพร งามดี',
        license: 'ภ.23456',
        role: 'ผู้มีหน้าที่ปฏิบัติการ',
        hours: '13:00–21:00',
        photo: '/mock/pharmacist-2.svg',
      },
    ],
  },
  {
    id: 2,
    name: 'ร้านยาเภสัชรักษ์',
    licenseNo: 'นบ.55/2562',
    type: 'ร้านยาเดี่ยว',
    address: '88 ถ.รัตนาธิเบศร์ ต.บางกระสอ อ.เมือง',
    province: 'นนทบุรี',
    licensee: 'ภญ.อรุณี มีสุข',
    phone: '02-000-1002',
    certStatus: 'N',
    hours: 'ทุกวัน 09:00–20:00',
    // สาธิตกรณีไม่มีรูปบางส่วน (ไม่มีมุมใกล้และไม่มีรูปเภสัชกร)
    photos: {
      wide: '/mock/shop-wide.svg',
    },
    pharmacists: [
      {
        name: 'ภญ.อรุณี มีสุข',
        license: 'ภ.34567',
        role: 'ผู้มีหน้าที่ปฏิบัติการ',
        hours: '09:00–20:00',
      },
    ],
  },
  {
    id: 3,
    name: 'ร้านยาดอยคำเภสัช',
    licenseNo: 'ชม.302/2561',
    qualityNo: 'QP-2565-0311',
    type: 'ร้านยาเดี่ยว',
    address: '9 ถ.นิมมานเหมินท์ ต.สุเทพ อ.เมือง',
    province: 'เชียงใหม่',
    licensee: 'ภก.อนันต์ ดอยคำ',
    phone: '053-000-104',
    certStatus: 'E',
    certIssued: '2022-11-15',
    certExpires: '2025-11-14',
    hours: 'ทุกวัน 09:00–21:00',
    pharmacists: [
      {
        name: 'ภก.อนันต์ ดอยคำ',
        license: 'ภ.56789',
        role: 'ผู้มีหน้าที่ปฏิบัติการ',
        hours: '09:00–21:00',
      },
    ],
  },
  {
    id: 4,
    name: 'ร้านยาขอนแก่นฟาร์มา',
    licenseNo: 'ขก.77/2563',
    type: 'ร้านยาเดี่ยว',
    address: '200 ถ.มิตรภาพ ต.ในเมือง อ.เมือง',
    province: 'ขอนแก่น',
    licensee: 'ภญ.สุนิสา แก่นใจ',
    phone: '043-000-105',
    certStatus: 'N',
    hours: 'ทุกวัน 08:30–20:30',
    pharmacists: [
      {
        name: 'ภญ.สุนิสา แก่นใจ',
        license: 'ภ.67890',
        role: 'ผู้มีหน้าที่ปฏิบัติการ',
        hours: '08:30–20:30',
      },
    ],
  },
  {
    id: 5,
    name: 'ร้านยาใกล้บ้าน รังสิต',
    licenseNo: 'ปท.21/2558',
    qualityNo: 'QP-2563-0450',
    type: 'ร้านยาเครือข่าย (Chain)',
    address: '45 ถ.พหลโยธิน ต.ประชาธิปัตย์ อ.ธัญบุรี',
    province: 'ปทุมธานี',
    licensee: 'บริษัท ใกล้บ้าน จำกัด',
    phone: '02-000-1003',
    certStatus: 'A',
    certIssued: '2024-05-10',
    certExpires: '2027-05-09',
    hours: 'ทุกวัน 08:00–22:00',
    pharmacists: [
      {
        name: 'ภก.วิทยา รอบรู้',
        license: 'ภ.45678',
        role: 'ผู้มีหน้าที่ปฏิบัติการ',
        hours: '08:00–16:00',
      },
    ],
  },
  {
    id: 6,
    name: 'ร้านยาฟาร์มาแคร์ เซ็นทรัล',
    licenseNo: 'กท.889/2565',
    type: 'ร้านยาเครือข่าย (Chain)',
    address: '99/1 ถ.พระราม 9 แขวงห้วยขวาง เขตห้วยขวาง',
    province: 'กรุงเทพมหานคร',
    licensee: 'บริษัท ฟาร์มาแคร์ จำกัด',
    phone: '02-000-1006',
    certStatus: 'N',
    hours: 'ทุกวัน 08:00–22:00',
    photos: {
      wide: '/mock/shop-wide-chain.svg',
      closeup: '/mock/shop-closeup-chain.svg',
    },
    pharmacists: [
      {
        name: 'ภญ.กนกวรรณ ใจเย็น',
        license: 'ภ.71001',
        role: 'ผู้มีหน้าที่ปฏิบัติการ',
        hours: '08:00–16:00',
        photo: '/mock/pharmacist-1.svg',
      },
      {
        name: 'ภก.ณัฐวุฒิ แสงทอง',
        license: 'ภ.71002',
        role: 'ผู้มีหน้าที่ปฏิบัติการ',
        hours: '10:00–18:00',
        photo: '/mock/pharmacist-2.svg',
      },
      {
        name: 'ภญ.ปิยะนุช วงศ์ดี',
        license: 'ภ.71003',
        role: 'ผู้มีหน้าที่ปฏิบัติการ',
        hours: '14:00–22:00',
        photo: '/mock/pharmacist-3.svg',
      },
      {
        name: 'ภก.ธีรภัทร สุขสม',
        license: 'ภ.71004',
        role: 'เภสัชกรประจำร้าน',
        hours: 'จ.–ศ. 09:00–17:00',
        photo: '/mock/pharmacist-4.svg',
      },
      {
        name: 'ภญ.ชุติมา รักษ์ยา',
        license: 'ภ.71005',
        role: 'เภสัชกรประจำร้าน',
        hours: 'ส.–อา. 08:00–20:00',
        photo: '/mock/pharmacist-5.svg',
      },
    ],
  },
];

const applicant = (
  firstName: string,
  lastName: string,
  email: string,
  phone: string,
  relation: ApplicantRelation,
): Applicant => ({
  firstName,
  lastName,
  email,
  phone,
  lineId: '',
  relation,
  relationOther: '',
});

/** คำขอตั้งต้น — คำขอที่ยื่นระหว่าง demo เก็บต่อใน sessionStorage (ดู lib/api.ts) */
export const seedRequests: AccRequest[] = [
  {
    id: 'r1',
    no: 'NEW-6900012',
    pharmacyId: 2,
    assessorIds: [],
    payments: [],
    typeIds: [1],
    submittedAt: '2026-09-02T10:15:00',
    status: 'doc_review',
    applicant: applicant(
      'อรุณี',
      'มีสุข',
      'arunee@example.com',
      '0810000002',
      1,
    ),
    docs: [
      {
        name: 'ขย5-เภสัชรักษ์.pdf',
        type: 'สำเนาใบอนุญาตขายยา (ขย.5)',
        uploadedAt: '2026-09-02',
      },
    ],
    messages: [
      {
        from: 'ระบบ',
        at: '2026-09-02T10:15:00',
        text: 'ได้รับคำขอแล้ว',
        status: 'submitted',
      },
      {
        from: 'พิมพ์ใจ บริหาร',
        at: '2026-09-04T09:00:00',
        text: 'อยู่ระหว่างการดำเนินการตรวจสอบเอกสาร',
        status: 'doc_review',
      },
    ],
  },
  {
    id: 'r2',
    no: 'NEW-6900009',
    pharmacyId: 4,
    assessorIds: [],
    payments: [],
    typeIds: [1],
    submittedAt: '2026-08-11T09:40:00',
    status: 'need_docs',
    applicant: applicant(
      'สุนิสา',
      'แก่นใจ',
      'sunisa@example.com',
      '0810000004',
      2,
    ),
    docs: [],
    messages: [
      {
        from: 'พิมพ์ใจ บริหาร',
        at: '2026-08-15T10:00:00',
        text: 'กรุณาส่งเอกสารเพิ่มเติม ดังนี้ 1) แผนผังร้าน 2) ภาพถ่ายบริเวณจ่ายยา',
        status: 'need_docs',
      },
    ],
  },
  {
    id: 'r3',
    no: 'REN-6900002',
    pharmacyId: 3,
    assessorIds: [2],
    payments: [],
    gppScore: 87.7,
    typeIds: [2, 8],
    submittedAt: '2026-05-18T16:46:00',
    status: 'committee',
    applicant: applicant(
      'อนันต์',
      'ดอยคำ',
      'anan@example.com',
      '0810000003',
      1,
    ),
    docs: [],
    messages: [
      {
        from: 'พิมพ์ใจ บริหาร',
        at: '2026-08-01T09:00:00',
        text: 'สรร. ได้ตรวจประเมินเรียบร้อยแล้ว อยู่ระหว่างยื่นคณะกรรมการรับรอง',
        status: 'committee',
      },
    ],
  },
  {
    id: 'r4',
    no: 'CHG-6900003',
    pharmacyId: 5,
    assessorIds: [6],
    payments: [],
    typeIds: [6],
    submittedAt: '2026-03-14T10:00:00',
    status: 'cancelled',
    applicant: applicant(
      'วิทยา',
      'รอบรู้',
      'wittaya@example.com',
      '0810000005',
      3,
    ),
    docs: [],
    messages: [
      {
        from: 'วิทยา รอบรู้',
        at: '2026-03-20T09:00:00',
        text: 'ขอยกเลิกคำขอ',
        status: 'cancelled',
      },
    ],
  },
  {
    id: 'r5',
    no: 'REN-6600031',
    pharmacyId: 1,
    assessorIds: [],
    payments: [],
    typeIds: [2],
    submittedAt: '2023-06-20T14:00:00',
    status: 'approved',
    applicant: applicant(
      'สมชาย',
      'ใจดี',
      'somchai@example.com',
      '0810000001',
      3,
    ),
    docs: [],
    messages: [
      {
        from: 'พิมพ์ใจ บริหาร',
        at: '2023-12-20T10:00:00',
        text: 'ผ่านคณะกรรมการรับรองแล้ว',
        status: 'approved',
      },
    ],
  },
  {
    id: 'r6',
    no: 'NEW-6900011',
    pharmacyId: 5,
    assessorIds: [2, 6],
    payments: [
      {
        amount: 3000,
        fileName: 'สลิป-ใกล้บ้านรังสิต.jpg',
        paidAt: '2026-09-10T11:00:00',
      },
    ],
    typeIds: [1],
    submittedAt: '2026-09-08T09:30:00',
    status: 'assigned',
    visits: [{ date: '2026-10-22', methods: { 2: 'onsite', 6: 'online' } }],
    assignNote:
      'ร้านเคยถูกร้องเรียนเรื่องเภสัชกรไม่อยู่ร้าน ช่วยเช็คตารางเวลาเป็นพิเศษ',
    applicant: applicant(
      'สุนิสา',
      'แก่นใจ',
      'sunisa@example.com',
      '0810000004',
      1,
    ),
    docs: [
      {
        name: 'ขย5-ใกล้บ้านรังสิต.pdf',
        type: 'สำเนาใบอนุญาตขายยา (ขย.5)',
        uploadedAt: '2026-09-08',
      },
    ],
    messages: [
      {
        from: 'ระบบ',
        at: '2026-09-08T09:30:00',
        text: 'ได้รับคำขอแล้ว',
        status: 'submitted',
      },
      {
        from: 'พิมพ์ใจ บริหาร',
        at: '2026-09-15T14:00:00',
        text: 'มอบหมายผู้ตรวจประเมินแล้ว นัดตรวจแบบ On Site วันที่ 22 ต.ค. 2569',
        status: 'assigned',
      },
    ],
  },
  {
    id: 'r7',
    no: 'NEW-6900013',
    pharmacyId: 6,
    assessorIds: [],
    payments: [],
    typeIds: [1],
    submittedAt: '2026-12-15T10:30:00',
    status: 'doc_review',
    applicant: applicant(
      'กนกวรรณ',
      'ใจเย็น',
      'kanokwan@example.com',
      '0810000006',
      3,
    ),
    docs: [
      {
        name: 'ขย5-ฟาร์มาแคร์เซ็นทรัล.pdf',
        type: 'สำเนาใบอนุญาตขายยา (ขย.5)',
        uploadedAt: '2026-12-15',
      },
    ],
    messages: [
      {
        from: 'ระบบ',
        at: '2026-12-15T10:30:00',
        text: 'ได้รับคำขอแล้ว',
        status: 'submitted',
      },
      {
        from: 'พิมพ์ใจ บริหาร',
        at: '2026-12-16T09:15:00',
        text: 'อยู่ระหว่างการดำเนินการตรวจสอบเอกสาร',
        status: 'doc_review',
      },
    ],
  },
  {
    id: 'r8',
    no: 'CHG-6900014',
    pharmacyId: 1,
    assessorIds: [],
    payments: [],
    typeIds: [4],
    submittedAt: '2026-12-03T09:00:00',
    status: 'approved',
    applicant: applicant(
      'สมชาย',
      'ใจดี',
      'somchai@example.com',
      '0810000001',
      3,
    ),
    docs: [
      {
        name: 'หนังสือแต่งตั้งเภสัชกร-สุขภาพดี.pdf',
        type: 'หนังสือแต่งตั้งเภสัชกร',
        uploadedAt: '2026-12-03',
      },
    ],
    messages: [
      {
        from: 'ระบบ',
        at: '2026-12-03T09:00:00',
        text: 'ได้รับคำขอแล้ว',
        status: 'submitted',
      },
      {
        from: 'พิมพ์ใจ บริหาร',
        at: '2026-12-05T10:00:00',
        text: 'อยู่ระหว่างการดำเนินการตรวจสอบเอกสาร',
        status: 'doc_review',
      },
      {
        from: 'พิมพ์ใจ บริหาร',
        at: '2026-12-18T14:30:00',
        text: 'ผ่านคณะกรรมการรับรองแล้ว',
        status: 'approved',
      },
    ],
  },
];

/** ผู้ตรวจประเมิน — id 2 ตรงกับบัญชีทดลอง assessor01 */
export const assessors: Assessor[] = [
  { id: 2, name: 'ภญ.วรรณา ตรวจไว', province: 'นนทบุรี' },
  { id: 6, name: 'ภก.ธนพล ตรวจดี', province: 'กรุงเทพมหานคร' },
  { id: 7, name: 'ภญ.กมลา ใส่ใจ', province: 'ขอนแก่น' },
];
