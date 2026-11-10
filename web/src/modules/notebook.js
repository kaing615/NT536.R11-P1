const KEY = "orion.clues.v1";

export function initNotebook({ a, b, c, clearBtn, hint }) {
  const inputs = [a, b, c];

  function read() {
    try {
      return JSON.parse(sessionStorage.getItem(KEY) || "{}");
    } catch {
      return {};
    }
  }

  function write(data) {
    sessionStorage.setItem(KEY, JSON.stringify(data));
  }

  function syncHint() {
    const vals = inputs.map((el) => el.value.trim());
    const filled = vals.filter((v) => v !== "").length;
    if (!filled) hint.textContent = "Trống — hãy ghi khi nghe manh mối.";
    else if (filled < 3) hint.textContent = `Đã ghi ${filled}/3 — chưa đủ để thử cửa.`;
    else hint.textContent = "Đã ghi 3 chữ số. Tự sắp xếp và nhập tại máy 100.";
  }

  function load() {
    const data = read();
    a.value = data.a || "";
    b.value = data.b || "";
    c.value = data.c || "";
    syncHint();
  }

  function persistFromInputs() {
    inputs.forEach((el) => {
      el.value = el.value.replace(/\D/g, "").slice(0, 1);
    });
    write({ a: a.value, b: b.value, c: c.value });
    syncHint();
  }

  // input + change + blur: một số automation/IME chỉ phát change
  inputs.forEach((el) => {
    el.addEventListener("input", persistFromInputs);
    el.addEventListener("change", persistFromInputs);
    el.addEventListener("blur", persistFromInputs);
  });

  clearBtn.addEventListener("click", () => {
    a.value = "";
    b.value = "";
    c.value = "";
    sessionStorage.removeItem(KEY);
    syncHint();
    a.focus();
  });

  load();
}
