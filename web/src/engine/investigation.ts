import type { SaveData } from "./types";
import { allSecretsFound } from "./secrets";

/** Tell the player where to go and what to use, without giving puzzle answers. */
export function investigationStep(save: SaveData) {
  const f = save.flags;
  const page = save.pageId;
  const scraps = ["got_scrap_a", "got_scrap_b", "got_scrap_c"].filter((key) => f[key]).length;
  if (!f.directory_complete)
    return {
      chapter: "01",
      name: "Tìm danh bạ điện thoại",
      objective: f.scraps_ready || scraps === 3
        ? "Bấm «Ghép danh bạ» trên bàn để ghép 3 mảnh giấy."
        : `Tìm 3 mảnh giấy quanh bàn làm việc. Đã tìm ${scraps}/3 mảnh. Bấm «Quan sát» để dễ tìm hơn.`,
    };
  if (!f.cctv_complete)
    return {
      chapter: "02",
      name: "Xem camera phòng bảo vệ",
      objective: page === "page_guard"
        ? "Bấm màn hình camera. Xếp 6 hình từ lúc sớm nhất đến muộn nhất."
        : "Bấm cửa bên trái văn phòng để sang phòng bảo vệ.",
    };
  if (!f.heard101)
    return {
      chapter: "02",
      name: "Lấy phần mã thứ nhất",
      objective: "Bấm «Điện thoại», gọi 101 và ghi lại chữ số bảo vệ nhắc đến.",
    };
  if (!f.terminal_complete)
    return {
      chapter: "03",
      name: "Mở hồ sơ vụ tai nạn",
      objective: page === "page_archive"
        ? "Bấm máy tính trong kho. Làm theo yêu cầu đăng nhập trên màn hình."
        : "Từ phòng bảo vệ, đi sang kho lưu trữ rồi bấm máy tính.",
    };
  if (!f.heard102)
    return {
      chapter: "03",
      name: "Lấy phần mã thứ hai",
      objective: "Bấm «Điện thoại», gọi 102 và ghi lại chữ số của kho lưu trữ.",
    };
  if (!f.cables_complete)
    return {
      chapter: "04",
      name: "Sửa đường dây điện thoại",
      objective: page !== "page_hacker"
        ? "Từ kho lưu trữ, đi sang phòng kỹ thuật để sửa đường dây."
        : !f.got_rack_note
          ? "Bấm tờ ghi chú trên tủ nối dây để đọc cách nối."
          : "Bấm bảng nối dây. Nối 4 dây theo tờ ghi chú vừa đọc.",
    };
  if (!f.heard103)
    return {
      chapter: "05",
      name: "Lấy phần mã cuối cùng",
      objective: "Bấm «Điện thoại», gọi 103 và ghi lại chữ số Minh nhắc đến.",
    };
  return {
    chapter: "05",
    name: "Nhập mã để mở cửa",
    objective: page === "page_door"
      ? "Bấm bàn phím cửa. Nhập 3 số theo thứ tự đã nghe từ máy 101, 102, 103."
      : page === "page_office"
        ? "Bấm cửa thoát hiểm bên phải văn phòng để đến chỗ nhập mã."
        : page === "page_guard"
          ? "Về văn phòng, rồi bấm cửa thoát hiểm bên phải."
          : page === "page_archive"
            ? "Sang phòng kỹ thuật, rồi chọn «Sang cửa thoát hiểm»."
            : "Bấm lối «Sang cửa thoát hiểm» ở cuối phòng kỹ thuật.",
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
    question: "Bản ghi lời phản đối của Minh được lưu ở đâu?",
    evidence: "Máy kỹ thuật ghi rõ ngày 07/11; phân biệt tin nhắn đã lưu với cuộc gọi trực tiếp.",
    options: [
      ["102", "102, Kho lưu trữ"],
      ["101", "101, Bảo vệ"],
      ["103", "103, Phòng kỹ thuật"],
    ],
    answer: "103",
  },
  {
    id: "incident",
    question: "Chứng cứ nào bác bỏ kết luận Minh tự gây tai nạn?",
    evidence: "Đối chiếu hai bản báo cáo với tài khoản trong sổ trực.",
    options: [
      ["power", "Mất điện toàn thành phố"],
      ["lock", "Duy yêu cầu tắt chế độ tự mở cửa, rồi sửa báo cáo để đổ lỗi cho Minh"],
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
