import type { Game } from "@/engine/game";
import { DEDUCTIONS, solveDossier } from "@/engine/investigation";
import { SECRETS, allSecretsFound } from "@/engine/secrets";
import { escapeHtml } from "@/puzzles/content";
import { sfx } from "@/engine/sfx";

export function mountDossier(host: HTMLElement, game: Game): void {
  const save = game.save;
  const ready = allSecretsFound(save);
  host.innerHTML = `
    <div class="dossier-heading"><span class="eyebrow">HỒ SƠ PHỤ / 0711</span><h3>Ai ở đầu dây bên kia?</h3>
    <p>Ba dấu vết. Một câu chuyện chưa được kể hết.</p></div>
    <ol class="evidence-list">${SECRETS.map((s, i) => `<li class="${save.flags[`secret_${s.id}`] ? "is-found" : ""}"><span>0${i + 1}</span><p>${save.flags[`secret_${s.id}`] ? escapeHtml(s.journal) : ["Một danh tính bị bỏ quên trong văn phòng.", "Một ghi chép khác thường ở phòng bảo vệ.", "Một hồ sơ bị xé trong kho lưu trữ."][i]}</p></li>`).join("")}</ol>
    ${
      ready
        ? `<form class="deduction-form">
      ${DEDUCTIONS.map((q) => `<fieldset aria-describedby="deduction-help-${q.id}"><legend>${q.question}</legend><small id="deduction-help-${q.id}">${q.evidence}</small>${q.options.map(([v, t]) => `<label class="deduction-option"><input type="radio" name="${q.id}" value="${v}" required ${save.flags[`deduction_${q.id}`] === v ? "checked" : ""}><span>${t}</span></label>`).join("")}</fieldset>`).join("")}
      <button class="btn btn-primary" type="submit">Kết nối chứng cứ</button>
    </form>`
        : `<p class="dossier-locked">Tìm đủ ba hồ sơ để kết nối chứng cứ. Nhánh điều tra này không bắt buộc để thoát.</p>`
    }
    <p class="deduction-result" data-deduction-result role="status"></p>`;
  const result = host.querySelector<HTMLElement>("[data-deduction-result]")!;
  const form = host.querySelector<HTMLFormElement>("form");
  const solved = () => {
    result.textContent =
      "Hồ sơ đã khép lại. Minh từng mắc kẹt vì cùng một lỗi khóa. Những cuộc gọi từ căn phòng trống dường như đang dẫn bạn ra ngoài. Nhưng ai thực sự đang giúp bạn?";
    host.classList.add("is-solved");
    form
      ?.querySelectorAll<HTMLInputElement | HTMLButtonElement>("input, button")
      .forEach((el) => (el.disabled = true));
  };
  if (save.flags.dossier_solved) solved();
  form?.addEventListener("change", () => {
    for (const [key, value] of new FormData(form)) save.flags[`deduction_${key}`] = String(value);
    game.persist();
  });
  form?.addEventListener("submit", (event) => {
    event.preventDefault();
    const answers = Object.fromEntries([...new FormData(form)].map(([k, v]) => [k, String(v)]));
    if (solveDossier(save, answers)) {
      solved();
      sfx("solve");
      game.persist();
      game.announce("Đã giải mã hồ sơ M.");
    } else {
      result.textContent =
        "Có chi tiết chưa khớp. Đọc lại thẻ nhân viên, số máy trong sổ trực và nguyên nhân sự cố. Chưa trừ thời gian cho suy luận này.";
    }
  });
}
