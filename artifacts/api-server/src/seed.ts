import { db, usersTable, assetsTable, trackingLogsTable, alertsTable, activityLogTable } from "@workspace/db";
import { count } from "drizzle-orm";
import { logger } from "./lib/logger";

export async function seedIfEmpty() {
  const [{ cnt }] = await db.select({ cnt: count() }).from(usersTable);
  if (Number(cnt) > 0) return;

  logger.info("No users found — seeding initial data");

  const adminHash = "$2b$10$THLr8PPT152Gh0BSGHzqCe8QJ.xLm6afVxGf8yRpZl21Lh/1fYobe";
  const userHash  = "$2b$10$YOMgQWJGOLhAZxzih7HqWuX9l7IfHiNqogDyGbIu3U/BYXHklk5jq";

  const users = await db.insert(usersTable).values([
    { name: "Admin Kim",    email: "admin@skaichips.com",        password: adminHash, role: "admin", company: "SKAIChips", department: "Operations",       phone: "+82-10-1234-5678", status: "active" },
    { name: "Park Junhee",  email: "junhee.park@skaichips.com",  password: userHash,  role: "user",  company: "SKAIChips", department: "Logistics",         phone: "+82-10-2345-6789", status: "active" },
    { name: "Lee Soyeon",   email: "soyeon.lee@skaichips.com",   password: userHash,  role: "user",  company: "SKAIChips", department: "Pharmaceutical",    phone: "+82-10-3456-7890", status: "active" },
    { name: "Choi Minhyuk", email: "minhyuk.choi@skaichips.com", password: userHash,  role: "user",  company: "SKAIChips", department: "Hospital Supply",   phone: "+82-10-4567-8901", status: "active" },
    { name: "Jung Yuna",    email: "yuna.jung@skaichips.com",    password: userHash,  role: "user",  company: "SKAIChips", department: "Construction",      phone: "+82-10-5678-9012", status: "active" },
    { name: "Han Dongjun",  email: "dongjun.han@skaichips.com",  password: userHash,  role: "user",  company: "SKAIChips", department: "Warehouse",         phone: "+82-10-6789-0123", status: "active" },
  ]).returning();

  const [u2, u3, u4, u5, u6] = [users[1].id, users[2].id, users[3].id, users[4].id, users[5].id];

  const assets = await db.insert(assetsTable).values([
    { tagId: "SKC-L001", name: "Cold Chain Shipping Container #1", category: "logistics",      status: "in_transit", location: "Incheon Port → Busan",          temperature: "3.2",   minTemperature: "0",    maxTemperature: "8",    batteryLevel: 87,  description: "Refrigerated container for perishables",    assignedUserId: u2 },
    { tagId: "SKC-L002", name: "Pallet Jack Unit Alpha",           category: "logistics",      status: "active",     location: "Incheon Warehouse A",           temperature: null,    minTemperature: null,   maxTemperature: null,   batteryLevel: 92,  description: "Electric pallet jack - dock 3",              assignedUserId: u2 },
    { tagId: "SKC-L003", name: "Cargo Van Fleet #7",              category: "logistics",      status: "in_transit", location: "Seoul → Daejeon Highway",        temperature: null,    minTemperature: null,   maxTemperature: null,   batteryLevel: 65,  description: "Last-mile delivery van",                     assignedUserId: u2 },
    { tagId: "SKC-L004", name: "Forklift FL-204",                 category: "logistics",      status: "active",     location: "Incheon Warehouse B",            temperature: null,    minTemperature: null,   maxTemperature: null,   batteryLevel: 78,  description: "Toyota forklift - bay 12",                   assignedUserId: u2 },
    { tagId: "SKC-L005", name: "Thermal Shipping Box Set",        category: "logistics",      status: "in_storage", location: "Storage Room 3",                 temperature: "6.1",   minTemperature: "0",    maxTemperature: "10",   batteryLevel: 41,  description: "Insulated boxes for cold delivery",          assignedUserId: u2 },
    { tagId: "SKC-L006", name: "GPS Tracking Beacon B-33",        category: "logistics",      status: "warning",    location: "Unknown - Last: Busan",           temperature: null,    minTemperature: null,   maxTemperature: null,   batteryLevel: 12,  description: "Signal weak - battery critical",              assignedUserId: u2 },
    { tagId: "SKC-P001", name: "Insulin Storage Unit A",          category: "pharmaceutical", status: "active",     location: "Pharmacy Cold Room 1",           temperature: "4.5",   minTemperature: "2",    maxTemperature: "8",    batteryLevel: 95,  description: "Insulin vials - requires 2-8°C",             assignedUserId: u3 },
    { tagId: "SKC-P002", name: "Chemotherapy Drug Kit #22",       category: "pharmaceutical", status: "in_transit", location: "Hospital Courier Vehicle",        temperature: "5.1",   minTemperature: "2",    maxTemperature: "8",    batteryLevel: 73,  description: "High-priority oncology shipment",            assignedUserId: u3 },
    { tagId: "SKC-P003", name: "Vaccine Batch VB-2026-04",        category: "pharmaceutical", status: "active",     location: "Central Pharmacy",               temperature: "3.8",   minTemperature: "2",    maxTemperature: "8",    batteryLevel: 89,  description: "COVID booster batch - expires 2026-09",      assignedUserId: u3 },
    { tagId: "SKC-P004", name: "Blood Sample Carrier #5",         category: "pharmaceutical", status: "warning",    location: "Lab Transport",                  temperature: "7.9",   minTemperature: "2",    maxTemperature: "8",    batteryLevel: 34,  description: "Temperature nearing upper limit",             assignedUserId: u3 },
    { tagId: "SKC-P005", name: "Antibiotics Storage Box",         category: "pharmaceutical", status: "in_storage", location: "Pharmacy Warehouse",              temperature: "18.2",  minTemperature: "15",   maxTemperature: "25",   batteryLevel: 61,  description: "Oral antibiotics - room temperature",        assignedUserId: u3 },
    { tagId: "SKC-P006", name: "Controlled Substance Safe C-7",   category: "pharmaceutical", status: "active",     location: "Secure Pharmacy Vault",           temperature: null,    minTemperature: null,   maxTemperature: null,   batteryLevel: 99,  description: "Biometric access - narcotics storage",       assignedUserId: u3 },
    { tagId: "SKC-H001", name: "Mobile ICU Ventilator #3",        category: "hospital",       status: "active",     location: "ICU Room 305",                   temperature: null,    minTemperature: null,   maxTemperature: null,   batteryLevel: 100, description: "Phillips V60 - fully operational",           assignedUserId: u4 },
    { tagId: "SKC-H002", name: "Surgical Robot Arm Unit B",       category: "hospital",       status: "in_storage", location: "OR Equipment Room",               temperature: null,    minTemperature: null,   maxTemperature: null,   batteryLevel: 85,  description: "Awaiting next surgery schedule",              assignedUserId: u4 },
    { tagId: "SKC-H003", name: "Patient Monitoring System 7",     category: "hospital",       status: "active",     location: "Ward 4 - Bed 12",                temperature: null,    minTemperature: null,   maxTemperature: null,   batteryLevel: 77,  description: "Continuous vitals monitor",                  assignedUserId: u4 },
    { tagId: "SKC-H004", name: "Portable Defibrillator Set",      category: "hospital",       status: "active",     location: "Emergency Dept.",                temperature: null,    minTemperature: null,   maxTemperature: null,   batteryLevel: 91,  description: "AED - checked 2026-05-01",                   assignedUserId: u4 },
    { tagId: "SKC-H005", name: "Infusion Pump IP-88",             category: "hospital",       status: "warning",    location: "Ward 2 - Bed 7",                 temperature: "36.5",  minTemperature: null,   maxTemperature: null,   batteryLevel: 23,  description: "Low battery - needs replacement",             assignedUserId: u4 },
    { tagId: "SKC-H006", name: "Wheelchair Fleet W-14",           category: "hospital",       status: "active",     location: "Rehab Center",                   temperature: null,    minTemperature: null,   maxTemperature: null,   batteryLevel: null,description: "Electric wheelchair - wing B",                assignedUserId: u4 },
    { tagId: "SKC-C001", name: "Tower Crane TC-Alpha",            category: "construction",   status: "active",     location: "Site A - Block 3",               temperature: null,    minTemperature: null,   maxTemperature: null,   batteryLevel: null,description: "Main tower crane - 50T capacity",             assignedUserId: u5 },
    { tagId: "SKC-C002", name: "Concrete Mixer CM-7",             category: "construction",   status: "in_transit", location: "Site A → Site B",                temperature: null,    minTemperature: null,   maxTemperature: null,   batteryLevel: 54,  description: "Transit between sites",                      assignedUserId: u5 },
    { tagId: "SKC-C003", name: "Safety Helmet Batch SH-200",      category: "construction",   status: "active",     location: "Site A Warehouse",               temperature: null,    minTemperature: null,   maxTemperature: null,   batteryLevel: null,description: "200 units - BLE tagged",                     assignedUserId: u5 },
    { tagId: "SKC-C004", name: "Surveying Drone Unit #2",         category: "construction",   status: "active",     location: "Site B - Zone 4",                temperature: null,    minTemperature: null,   maxTemperature: null,   batteryLevel: 68,  description: "DJI surveying drone",                        assignedUserId: u5 },
    { tagId: "SKC-C005", name: "Scaffolding Set SC-12",           category: "construction",   status: "in_storage", location: "Central Equipment Yard",          temperature: null,    minTemperature: null,   maxTemperature: null,   batteryLevel: null,description: "Ringlock scaffolding - 500sqm",              assignedUserId: u5 },
    { tagId: "SKC-C006", name: "Excavator EX-330",                category: "construction",   status: "lost",       location: "Unknown",                        temperature: null,    minTemperature: null,   maxTemperature: null,   batteryLevel: 5,   description: "Missing since 2026-04-28",                   assignedUserId: u5 },
    { tagId: "SKC-CL001",name: "Protective Workwear Set A",       category: "clothing",       status: "active",     location: "Warehouse C - Rack 5",           temperature: null,    minTemperature: null,   maxTemperature: null,   batteryLevel: null,description: "50 sets of class-3 PPE",                     assignedUserId: u6 },
    { tagId: "SKC-CL002",name: "Cleanroom Suits Batch #4",        category: "clothing",       status: "in_storage", location: "Sterile Storage Room",            temperature: null,    minTemperature: null,   maxTemperature: null,   batteryLevel: null,description: "Class 100 cleanroom suits",                  assignedUserId: u6 },
    { tagId: "SKC-CL003",name: "High-Vis Jackets Set B",          category: "clothing",       status: "active",     location: "Site A Entry",                   temperature: null,    minTemperature: null,   maxTemperature: null,   batteryLevel: null,description: "30 units - EN471 certified",                 assignedUserId: u6 },
    { tagId: "SKC-F001", name: "Fresh Produce Container #1",      category: "food",           status: "active",     location: "Cold Storage Unit 2",             temperature: "4.1",   minTemperature: "2",    maxTemperature: "6",    batteryLevel: 82,  description: "Mixed vegetables - expires 2026-05-07",      assignedUserId: u6 },
    { tagId: "SKC-F002", name: "Frozen Meat Batch FM-33",         category: "food",           status: "in_transit", location: "Refrigerated Truck RT-9",         temperature: "-18.2", minTemperature: "-22",  maxTemperature: "-15",  batteryLevel: 71,  description: "Frozen beef - Busan market delivery",        assignedUserId: u6 },
    { tagId: "SKC-F003", name: "Dairy Products DP-12",            category: "food",           status: "warning",    location: "Distribution Center",             temperature: "9.2",   minTemperature: "2",    maxTemperature: "8",    batteryLevel: 44,  description: "Temperature above threshold",                assignedUserId: u6 },
    { tagId: "SKC-F004", name: "Dry Goods Pallet DG-44",          category: "food",           status: "active",     location: "Warehouse A - Bay 7",             temperature: "22.1",  minTemperature: "15",   maxTemperature: "25",   batteryLevel: 90,  description: "Rice, flour - ambient temp storage",         assignedUserId: u6 },
    { tagId: "SKC-E001", name: "Industrial Laser Scanner",        category: "equipment",      status: "active",     location: "QC Lab Room 2",                  temperature: null,    minTemperature: null,   maxTemperature: null,   batteryLevel: 88,  description: "FARO Focus scanner - precision QC",          assignedUserId: null },
    { tagId: "SKC-E002", name: "CNC Machine Unit CNC-3",          category: "equipment",      status: "in_storage", location: "Manufacturing Floor B",            temperature: null,    minTemperature: null,   maxTemperature: null,   batteryLevel: null,description: "Awaiting maintenance",                       assignedUserId: null },
  ]).returning();

  const byTag = Object.fromEntries(assets.map(a => [a.tagId, a.id]));

  await db.insert(trackingLogsTable).values([
    { assetId: byTag["SKC-L001"], location: "Incheon Port - Gate 7",        temperature: "3.5",   status: "in_transit", message: "컨테이너 출발" },
    { assetId: byTag["SKC-L001"], location: "Seoul Ring Road Checkpoint",    temperature: "3.2",   status: "in_transit", message: "중간 경유지 통과" },
    { assetId: byTag["SKC-L001"], location: "Incheon Port → Busan",          temperature: "3.2",   status: "in_transit", message: "현재 위치 확인" },
    { assetId: byTag["SKC-P001"], location: "Cold Room Entry",               temperature: "4.8",   status: "active",     message: "인슐린 입고 확인" },
    { assetId: byTag["SKC-P001"], location: "Pharmacy Cold Room 1",          temperature: "4.5",   status: "active",     message: "정기 온도 체크" },
    { assetId: byTag["SKC-P002"], location: "Hospital Dispatch",             temperature: "5.3",   status: "in_transit", message: "항암제 발송" },
    { assetId: byTag["SKC-P002"], location: "Hospital Courier Vehicle",       temperature: "5.1",   status: "in_transit", message: "배송 중" },
    { assetId: byTag["SKC-H001"], location: "ICU Entry",                     temperature: null,    status: "active",     message: "장비 이동 확인" },
    { assetId: byTag["SKC-H001"], location: "ICU Room 305",                  temperature: null,    status: "active",     message: "정위치 확인" },
    { assetId: byTag["SKC-C001"], location: "Equipment Yard",                temperature: null,    status: "active",     message: "크레인 현장 반입" },
    { assetId: byTag["SKC-C001"], location: "Site A - Block 3",              temperature: null,    status: "active",     message: "조립 완료" },
    { assetId: byTag["SKC-C002"], location: "Site B",                        temperature: null,    status: "in_transit", message: "장비 이동 시작" },
    { assetId: byTag["SKC-C002"], location: "Site A → Site B",               temperature: null,    status: "in_transit", message: "이동 중" },
    { assetId: byTag["SKC-F001"], location: "Cold Storage Unit 2",           temperature: "4.1",   status: "active",     message: "신선식품 입고" },
    { assetId: byTag["SKC-F002"], location: "Dispatch Center",               temperature: "-18.0", status: "in_transit", message: "냉동육 출발" },
    { assetId: byTag["SKC-F002"], location: "Refrigerated Truck RT-9",       temperature: "-18.2", status: "in_transit", message: "배송 중" },
  ]);

  await db.insert(alertsTable).values([
    { assetId: byTag["SKC-L006"], type: "battery_low",      severity: "critical", message: "GPS 비콘 배터리 12% — 즉시 교체 필요",        resolved: false },
    { assetId: byTag["SKC-P004"], type: "temperature_high", severity: "high",     message: "혈액 샘플 온도 7.9°C — 허용치(8°C) 근접",     resolved: false },
    { assetId: byTag["SKC-H003"], type: "battery_low",      severity: "high",     message: "인퓨전 펌프 배터리 23% — 교체 권고",           resolved: true,  resolvedAt: new Date() },
    { assetId: byTag["SKC-H005"], type: "battery_low",      severity: "medium",   message: "인퓨전 펌프 배터리 23% — 교체 권고",           resolved: false },
    { assetId: byTag["SKC-C006"], type: "lost",             severity: "critical", message: "굴착기 EX-330 — 2026-04-28 이후 신호 없음",    resolved: false },
    { assetId: byTag["SKC-F003"], type: "temperature_high", severity: "high",     message: "유제품 온도 9.2°C — 허용치(8°C) 초과",         resolved: false },
    { assetId: byTag["SKC-L003"], type: "location_change",  severity: "low",      message: "화물 밴 예상 경로 이탈 감지",                   resolved: true,  resolvedAt: new Date() },
    { assetId: byTag["SKC-P002"], type: "temperature_high", severity: "medium",   message: "항암제 키트 온도 5.3°C — 모니터링 중",          resolved: true,  resolvedAt: new Date() },
    { assetId: byTag["SKC-C002"], type: "location_change",  severity: "low",      message: "콘크리트 믹서 현장 이동 확인",                  resolved: true,  resolvedAt: new Date() },
    { assetId: byTag["SKC-P003"], type: "temperature_low",  severity: "medium",   message: "백신 배치 온도 3.8°C — 정상 범위 내",           resolved: true,  resolvedAt: new Date() },
  ]);

  await db.insert(activityLogTable).values([
    { assetId: byTag["SKC-L001"], type: "location_update",    description: "냉장 컨테이너 #1 — 위치 업데이트: 인천항 → 부산" },
    { assetId: byTag["SKC-L006"], type: "alert_created",      description: "GPS 비콘 B-33 — 배터리 위험 경보 발생" },
    { assetId: byTag["SKC-P001"], type: "temperature_update", description: "인슐린 보관 유닛 A — 온도 정상(4.5°C)" },
    { assetId: byTag["SKC-P002"], type: "status_change",      description: "항암제 키트 #22 — 상태 변경: 보관 → 배송 중" },
    { assetId: byTag["SKC-P004"], type: "alert_created",      description: "혈액 샘플 캐리어 #5 — 온도 상한 경보 발생" },
    { assetId: byTag["SKC-H001"], type: "location_update",    description: "이동형 ICU 인공호흡기 #3 — ICU 305호실 배치 확인" },
    { assetId: byTag["SKC-H005"], type: "alert_created",      description: "인퓨전 펌프 IP-88 — 배터리 부족 경보" },
    { assetId: byTag["SKC-C001"], type: "location_update",    description: "타워 크레인 TC-Alpha — 현장 A 3구역 배치" },
    { assetId: byTag["SKC-C002"], type: "location_update",    description: "콘크리트 믹서 CM-7 — 현장 A→B 이동 시작" },
    { assetId: byTag["SKC-C006"], type: "alert_created",      description: "굴착기 EX-330 — 분실 상태 등록" },
    { assetId: byTag["SKC-F002"], type: "location_update",    description: "냉동육 배치 FM-33 — 냉장 트럭 RT-9 출발" },
    { assetId: byTag["SKC-F003"], type: "alert_created",      description: "유제품 DP-12 — 온도 상한 초과 경보" },
  ]);

  logger.info("Seed data inserted successfully");
}
