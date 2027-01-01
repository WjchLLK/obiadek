function required<T>(value: T | null): T {
  if (value === null) throw new Error("Missing criteria wizard element");
  return value;
}

export function initCriteriaWizard(form: HTMLFormElement, onCriteriaChange: () => void) {
  const panels = Array.from(form.querySelectorAll<HTMLElement>("[data-criteria-step]"));
  const back = required(form.querySelector<HTMLButtonElement>("#criteria-back"));
  const next = required(form.querySelector<HTMLButtonElement>("#criteria-next"));
  const skip = required(form.querySelector<HTMLButtonElement>("#criteria-skip"));
  const reset = required(form.querySelector<HTMLButtonElement>("#criteria-reset"));
  const progress = required(form.querySelector<HTMLElement>("#criteria-progress"));
  const people = required(form.querySelector<HTMLInputElement>("#people"));
  const error = required(form.querySelector<HTMLElement>("#people-error"));
  let current = 0;
  let pending = false;

  function render(focus = false) {
    panels.forEach((panel, index) => {
      panel.hidden = index !== current;
    });
    const heading = required(panels[current].querySelector<HTMLElement>("h2"));
    progress.textContent = `Krok ${current + 1} z ${panels.length}: ${heading.textContent.trim()}`;
    back.disabled = pending || current === 0;
    next.hidden = current === panels.length - 1;
    next.disabled = pending;
    skip.textContent = current === panels.length - 1 ? "Wyczyść wybór" : "Pomiń";
    skip.disabled = pending;
    reset.disabled = pending;
    if (focus) heading.focus();
  }

  back.addEventListener("click", () => {
    if (!pending && current > 0) {
      current--;
      render(true);
    }
  });
  const forward = () => {
    if (!pending && current < panels.length - 1) {
      current++;
      render(true);
    }
  };
  next.addEventListener("click", forward);
  skip.addEventListener("click", () => {
    if (pending) return;
    panels[current].querySelectorAll<HTMLSelectElement>("select").forEach((select) => {
      select.value = "";
    });
    panels[current].querySelectorAll<HTMLInputElement>('input[type="checkbox"]').forEach((checkbox) => {
      checkbox.checked = false;
    });
    onCriteriaChange();
    if (current < panels.length - 1) current++;
    render(true);
  });
  reset.addEventListener("click", () => {
    if (pending) return;
    form.reset();
    error.textContent = "";
    people.removeAttribute("aria-invalid");
    current = 0;
    onCriteriaChange();
    render(true);
  });
  people.addEventListener("input", () => {
    error.textContent = "";
    people.removeAttribute("aria-invalid");
  });
  form.addEventListener("submit", (event) => {
    if (pending || !/^(?:[1-9]|1\d|20)$/.test(people.value)) {
      event.preventDefault();
      event.stopImmediatePropagation();
      if (!pending) {
        error.textContent = "Podaj liczbę osób od 1 do 20.";
        people.setAttribute("aria-invalid", "true");
        people.focus();
      }
    }
  });
  render();
  return {
    setPending(value: boolean) {
      pending = value;
      render();
    },
  };
}
