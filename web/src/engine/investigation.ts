import type { SaveData } from "./types";
import { allSecretsFound } from "./secrets";

/** Objectives describe the next question, never the answer to a puzzle. */
export function investigationStep(save: SaveData) {
  const f = save.flags;
  if (!f.directory_complete)
    return {
      chapter: "01",
      name: "Đường dây im lặng",
      objective: f.scraps_ready
        ? "Ghép những mảnh danh bạ trong túi đồ."
        : `Tìm danh bạ bị xé. Đã tìm ${["got_scrap_a", "got_scrap_b", "got_scrap_c"].filter((k) => f[k]).length}/3 mảnh.`,
    };
  if (!f.cctv_complete)
    return {
      chapter: "02",
      name: "Dấu vết ca đêm",
      objective: "Sang phòng bảo vệ. Điều gì đã xảy ra trước khi đèn tắt?",
    };
  if (!f.terminal_complete)
    return {
      chapter: "03",
      name: "Một người đã rời đi",
      objective: "Tìm danh tính và giờ rời phòng trong đoạn ghi hình.",
    };
  if (!f.cables_complete)
    return {
      chapter: "04",
      name: "Nối lại tín hiệu",
      objective: "Tìm sơ đồ trong phòng kỹ thuật rồi khôi phục đường dây.",
    };
  return {
    chapter: "05",
    name: "Cuộc gọi cuối cùng",
    objective: "Nghe các máy 101, 102, 103. Ghép mã và mở cửa thoát hiểm.",
  };
}

export const DEDUCTIONS = [
  {
    id: "identity",
    question: "Chữ «M.» trong hồ sơ chỉ ai?",
    evidence: "Đối chiếu thẻ nhân viên với hồ sơ sự cố.",
    options: [
      ["guard", "Người bảo vệ ca đêm"],
      ["minh", "Minh, kỹ thuật viên tầng 7"],
      ["system", "Tên một hệ thống tự động"],
    ],
    answer: "minh",
  },
  {
    id: "line",
    question: "Đường dây nào xuất hiện dù căn phòng không có người?",
    evidence: "Sổ trực ghi lại một cuộc gọi lặp đi lặp lại.",
    options: [
      ["102", "102 · Kho lưu trữ"],
      ["101", "101 · Bảo vệ"],
      ["103", "103 · Phòng kỹ thuật"],
    ],
    answer: "103",
  },
  {
    id: "incident",
    question: "Điều gì nối sự cố cũ với đêm nay?",
    evidence: "Hồ sơ #0711 ghi lại nguyên nhân người kỹ thuật viên không thể rời tầng 7.",
    options: [
      ["power", "Mất điện toàn thành phố"],
      ["lock", "Hệ thống khóa lỗi, không ai bắt máy"],
      ["patrol", "Bảo vệ đổi lịch tuần tra"],
    ],
    answer: "lock",
  },
] as const;

export function solveDossier(save: SaveData, answers: Record<string, string>): boolean {
  if (!allSecretsFound(save) || !DEDUCTIONS.every((q) => answers[q.id] === q.answer)) return false;
  save.flags.dossier_solved = true;
  return true;
}
