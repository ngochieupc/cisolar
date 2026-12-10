/**
 * Dữ liệu PVout lý thuyết các tháng năm 2026 cho 34 tỉnh/thành phố Việt Nam (kWh/kWp/tháng).
 * Nguồn: Tập đoàn Điện lực Việt Nam (EVN) — Văn bản số 364/EVN-KDMBĐ ngày 20/01/2026 theo Nghị định 58/2025/NĐ-CP;
 * số liệu bức xạ từ Viện Khoa học Khí tượng Thủy văn và Biến đổi Khí hậu — Văn bản số 637/VKTTVBDKH-KHTC ngày 14/11/2025.
 */

export interface ProvincePvoutData {
  id: string;
  name: string;
  region: "north" | "central" | "south";
  monthlyPvout: [
    number, number, number, number, number, number,
    number, number, number, number, number, number
  ]; // T1..T12 (kWh/kWp)
  annualPvout: number; // Tổng năm (kWh/kWp/năm)
}

export const EVN_PVOUT_SOURCE_NOTE =
  "Nguồn: EVN văn bản 364/EVN-KDMBĐ ngày 20/01/2026 theo Nghị định 58/2025/NĐ-CP; số liệu bức xạ từ Viện Khoa học Khí tượng Thủy văn và Biến đổi Khí hậu văn bản 637/VKTTVBDKH-KHTC ngày 14/11/2025.";

export const DAYS_IN_MONTH_2026: readonly number[] = [
  31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31
];

export const VN_PROVINCE_PVOUT_2026: ProvincePvoutData[] = [
  { id: "tuyen-quang", name: "Tuyên Quang", region: "north", monthlyPvout: [49, 37, 52, 68, 108, 109, 120, 112, 107, 93, 80, 63], annualPvout: 998 },
  { id: "cao-bang", name: "Cao Bằng", region: "north", monthlyPvout: [57, 54, 62, 77, 108, 115, 115, 114, 110, 98, 86, 69], annualPvout: 1065 },
  { id: "lai-chau", name: "Lai Châu", region: "north", monthlyPvout: [105, 107, 128, 134, 139, 104, 119, 117, 118, 111, 108, 101], annualPvout: 1391 },
  { id: "lao-cai", name: "Lào Cai", region: "north", monthlyPvout: [89, 92, 104, 111, 120, 113, 114, 108, 101, 92, 91, 88], annualPvout: 1223 },
  { id: "thai-nguyen", name: "Thái Nguyên", region: "north", monthlyPvout: [51, 36, 51, 65, 101, 102, 119, 105, 104, 91, 78, 60], annualPvout: 963 },
  { id: "dien-bien", name: "Điện Biên", region: "north", monthlyPvout: [110, 112, 129, 133, 139, 112, 123, 118, 123, 117, 111, 104], annualPvout: 1431 },
  { id: "lang-son", name: "Lạng Sơn", region: "north", monthlyPvout: [58, 42, 55, 68, 99, 103, 118, 103, 103, 91, 79, 63], annualPvout: 982 },
  { id: "son-la", name: "Sơn La", region: "north", monthlyPvout: [106, 103, 117, 121, 126, 120, 125, 120, 119, 114, 108, 102], annualPvout: 1381 },
  { id: "phu-tho", name: "Phú Thọ", region: "north", monthlyPvout: [46, 39, 54, 69, 103, 109, 109, 108, 100, 88, 76, 55], annualPvout: 956 },
  { id: "bac-ninh", name: "Bắc Ninh", region: "north", monthlyPvout: [47, 35, 49, 63, 98, 100, 108, 102, 95, 89, 75, 55], annualPvout: 916 },
  { id: "quang-ninh", name: "Quảng Ninh", region: "north", monthlyPvout: [55, 43, 57, 69, 98, 102, 109, 105, 100, 95, 81, 63], annualPvout: 977 },
  { id: "ha-noi", name: "Hà Nội", region: "north", monthlyPvout: [44, 33, 47, 63, 100, 105, 110, 104, 96, 85, 73, 52], annualPvout: 912 },
  { id: "hai-phong", name: "Hải Phòng", region: "north", monthlyPvout: [47, 33, 47, 61, 97, 101, 106, 102, 92, 87, 74, 55], annualPvout: 902 },
  { id: "hung-yen", name: "Hưng Yên", region: "north", monthlyPvout: [45, 31, 45, 62, 99, 106, 109, 103, 93, 84, 72, 52], annualPvout: 901 },
  { id: "ninh-binh", name: "Ninh Bình", region: "north", monthlyPvout: [53, 34, 49, 67, 109, 116, 120, 104, 98, 83, 74, 57], annualPvout: 964 },
  { id: "thanh-hoa", name: "Thanh Hóa", region: "central", monthlyPvout: [64, 45, 61, 80, 123, 129, 132, 115, 107, 90, 82, 66], annualPvout: 1094 },
  { id: "nghe-an", name: "Nghệ An", region: "central", monthlyPvout: [104, 85, 100, 108, 116, 121, 112, 112, 114, 99, 99, 99], annualPvout: 1269 },
  { id: "ha-tinh", name: "Hà Tĩnh", region: "central", monthlyPvout: [80, 62, 84, 118, 121, 133, 123, 120, 101, 77, 69, 64], annualPvout: 1152 },
  { id: "quang-tri", name: "Quảng Trị", region: "central", monthlyPvout: [87, 74, 92, 113, 125, 133, 114, 125, 103, 84, 84, 82], annualPvout: 1216 },
  { id: "hue", name: "Huế", region: "central", monthlyPvout: [93, 83, 99, 116, 131, 135, 119, 135, 106, 89, 88, 84], annualPvout: 1278 },
  { id: "da-nang", name: "Đà Nẵng", region: "central", monthlyPvout: [97, 86, 113, 131, 144, 139, 125, 139, 120, 95, 95, 86], annualPvout: 1370 },
  { id: "quang-ngai", name: "Quảng Ngãi", region: "central", monthlyPvout: [119, 121, 138, 145, 145, 136, 125, 129, 115, 108, 107, 108], annualPvout: 1496 },
  { id: "gia-lai", name: "Gia Lai", region: "central", monthlyPvout: [120, 116, 138, 150, 143, 133, 119, 141, 119, 113, 106, 98], annualPvout: 1496 },
  { id: "dak-lak", name: "Đắk Lắk", region: "central", monthlyPvout: [109, 114, 145, 148, 149, 142, 133, 139, 126, 113, 99, 92], annualPvout: 1509 },
  { id: "khanh-hoa", name: "Khánh Hòa", region: "central", monthlyPvout: [111, 115, 146, 152, 155, 152, 145, 153, 135, 117, 100, 94], annualPvout: 1575 },
  { id: "lam-dong", name: "Lâm Đồng", region: "south", monthlyPvout: [139, 139, 161, 152, 142, 129, 118, 130, 115, 121, 117, 120], annualPvout: 1583 },
  { id: "dong-nai", name: "Đồng Nai", region: "south", monthlyPvout: [140, 139, 150, 146, 141, 127, 122, 120, 113, 121, 122, 129], annualPvout: 1570 },
  { id: "tay-ninh", name: "Tây Ninh", region: "south", monthlyPvout: [113, 106, 123, 122, 130, 124, 115, 125, 105, 114, 110, 110], annualPvout: 1397 },
  { id: "ho-chi-minh", name: "Hồ Chí Minh", region: "south", monthlyPvout: [119, 110, 132, 126, 133, 120, 115, 123, 106, 116, 112, 114], annualPvout: 1426 },
  { id: "dong-thap", name: "Đồng Tháp", region: "south", monthlyPvout: [118, 111, 126, 127, 124, 112, 110, 118, 99, 106, 104, 107], annualPvout: 1362 },
  { id: "an-giang", name: "An Giang", region: "south", monthlyPvout: [123, 113, 121, 123, 123, 108, 104, 111, 96, 106, 105, 112], annualPvout: 1345 },
  { id: "vinh-long", name: "Vĩnh Long", region: "south", monthlyPvout: [112, 111, 128, 124, 121, 109, 104, 112, 97, 100, 100, 103], annualPvout: 1321 },
  { id: "can-tho", name: "Cần Thơ", region: "south", monthlyPvout: [111, 108, 121, 121, 118, 103, 99, 106, 94, 97, 97, 102], annualPvout: 1277 },
  { id: "ca-mau", name: "Cà Mau", region: "south", monthlyPvout: [109, 104, 117, 120, 119, 99, 96, 100, 90, 97, 95, 101], annualPvout: 1247 },
];

export function getProvincePvoutById(id?: string): ProvincePvoutData {
  return (
    VN_PROVINCE_PVOUT_2026.find((p) => p.id === id) ||
    VN_PROVINCE_PVOUT_2026.find((p) => p.id === "ho-chi-minh")!
  );
}
