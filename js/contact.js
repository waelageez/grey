/* The contact form. It sends in the background and answers on the page.
   Without this script the form still sends, through FormSubmit's own page.
   Everything else on the page (menu, scrolling, language) is in main.js. */
(function () {
  const form = document.getElementById("contact-form");
  const success = document.getElementById("success-message");
  const error = document.getElementById("error-message");
  if (!form) return;
  const button = form.querySelector('button[type="submit"]');
  /* only this address of FormSubmit may answer a script */
  const address = form.action.replace("formsubmit.co/", "formsubmit.co/ajax/");

  const show = (box) => {
    [success, error].forEach((el) => el.classList.toggle("hidden", el !== box));
    if (box) box.scrollIntoView({ block: "center", behavior: "smooth" });
  };

  /* FormSubmit is sometimes unreachable for a moment: try twice. A slow answer is not tried again,
     because the message may already have gone. */
  async function send(tries) {
    const slow = new AbortController();
    const timer = setTimeout(() => slow.abort(), 25000);
    let answer;
    try {
      answer = await fetch(address, {
        method: "POST",
        body: new FormData(form),
        headers: { Accept: "application/json" },
        signal: slow.signal,
      });
      if (answer.status >= 500) throw new Error("FormSubmit " + answer.status);
    } catch (problem) {
      if (slow.signal.aborted || tries < 2) throw problem;
      await new Promise((again) => setTimeout(again, 1500));
      return send(tries - 1);
    } finally {
      clearTimeout(timer);
    }
    const result = await answer.json();
    if (!answer.ok || String(result.success) !== "true") throw new Error(result.message || answer.status);
  }

  /* if it still fails, the visitor can send the same words on WhatsApp */
  function offerWhatsApp() {
    const text = ["name", "email", "phone", "message"].map((id) => form.elements[id].value.trim()).filter(Boolean).join("\n");
    document.getElementById("error-whatsapp").href = "https://wa.me/966565264415?text=" + encodeURIComponent(text);
  }

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    if (button.disabled) return;
    const label = button.textContent;
    button.disabled = true;
    button.textContent = document.documentElement.lang === "ar" ? "جارٍ الإرسال…" : "Sending…";
    show(null);

    try {
      await send(2);
      form.reset();
      show(success);
    } catch (problem) {
      console.error("Contact form:", problem);
      offerWhatsApp();
      show(error); // what the visitor wrote stays in the form
    } finally {
      button.disabled = false;
      button.textContent = label;
    }
  });

  form.addEventListener("input", () => show(null));
})();
