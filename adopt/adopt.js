for (const card of document.querySelectorAll(".pet-card")) {
  const image = card.querySelector("img");
  const actions = card.querySelectorAll("[data-sprite]");
  for (const action of actions) {
    action.addEventListener("click", () => {
      image.src = `../assets/${action.dataset.sprite}.png`;
      for (const button of actions) {
        button.setAttribute("aria-pressed", String(button === action));
      }
      image.dataset.action = action.dataset.sprite.split("-")[1];
      image.classList.remove("pet-action");
      requestAnimationFrame(() => requestAnimationFrame(() => image.classList.add("pet-action")));
    });
  }
}

const messageDialog = document.getElementById("pet-message-dialog");
const messageStatus = document.getElementById("pet-form-status");

document.getElementById("open-pet-message").addEventListener("click", () => {
  messageStatus.textContent = "";
  messageDialog.showModal();
});
document.getElementById("close-pet-message").addEventListener("click", () => messageDialog.close());

document.getElementById("pet-form").addEventListener("submit", event => {
  const name = event.currentTarget.elements.visitor;
  if (!name.value.trim()) {
    event.preventDefault();
    name.value = "";
    name.reportValidity();
    return;
  }

  if (["localhost", "127.0.0.1"].includes(window.location.hostname)) {
    event.preventDefault();
    messageStatus.textContent = "Preview only. Your message was not sent.";
  }
});
