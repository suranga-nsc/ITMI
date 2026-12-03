window.ITMI_EXTRAS = (function () {
  const MASTER_OWNER_KEY = "ITMI_MASTER_OWNER_SURANGA";
  const MASTER_OWNER_NAME = "M. A. SURANGA";

  // ඔබේ browser එකේ පමණක් Master owner enable කිරීමට:
  // localStorage.setItem("ITMI_MASTER_OWNER_SURANGA", "M. A. SURANGA")
  function isMasterSuranga() {
    try {
      const saved = String(localStorage.getItem(MASTER_OWNER_KEY) || "").trim().toUpperCase();
      return saved === MASTER_OWNER_NAME;
    } catch (e) {
      return false;
    }
  }

  function hideNonMasterOrgGenerators() {
    if (isMasterSuranga()) return;

    const selectors = [
      "[data-org-generator='true']",
      ".org-link-builder",
      "#orgGeneratorBox",
      "#orgCodeInput",
      "#openOrgAdminBtn",
      "#copyStudentLinkBtn"
    ];

    document.querySelectorAll(selectors.join(",")).forEach(el => {
      const card = el.closest("div[style*='border'], section, .card, .box") || el;
      card.style.display = "none";
      card.setAttribute("aria-hidden", "true");
    });

    document.querySelectorAll("div, section").forEach(el => {
      if (el.children.length > 0 && el.children.length <= 8) {
        const txt = (el.innerText || "").trim();
        if (
          txt.includes("වෙනත් ආයතන (Org) Link Generator") ||
          (txt.includes("ආයතන කේතය (Org Code") && txt.includes("Student Portal Link Copy"))
        ) {
          el.style.display = "none";
          el.setAttribute("aria-hidden", "true");
        }
      }
    });
  }

  function shareApplicationPdfToWhatsApp(appRecord, orgCode) {
    const org = orgCode || (window.ITMI_CLOUD ? window.ITMI_CLOUD.getOrg() : "ITMI");
    const name = appRecord.fullName || appRecord.name || "-";
    const phone = appRecord.whatsapp || "";
    const course = appRecord.course || appRecord.subject || "-";
    const school = appRecord.prevSchool || "-";
    const qual = appRecord.gradeOrQual || "-";
    const addr = appRecord.address || "-";
    const dateStr = appRecord.applyDate || new Date().toISOString().slice(0, 10);

    const summaryText =
      `*${org} — APPLICATION FORM SUMMARY*\n` +
      `Name: ${name}\n` +
      `Course/Subject: ${course}\n` +
      `WhatsApp: ${phone || "-"}\n` +
      `School: ${school}\n` +
      `Grade/Qual: ${qual}\n` +
      `Address: ${addr}\n` +
      `Date: ${dateStr}`;

    const cleanWa = String(phone).replace(/[^0-9]/g, "");
    const waUrl = cleanWa
      ? `https://wa.me/${cleanWa}?text=${encodeURIComponent(summaryText)}`
      : `https://wa.me/?text=${encodeURIComponent(summaryText)}`;

    const printWin = window.open("", "_blank", "width=780,height=900");
    if (printWin) {
      printWin.document.write(`
        <html><head><title>${org} Application - ${name}</title>
        <style>body{font-family:Arial,sans-serif;padding:28px;color:#111}h2{margin:0 0 12px}table{width:100%;border-collapse:collapse;margin-top:14px}td{border:1px solid #ccc;padding:8px 10px}.btn{margin-top:18px;padding:10px 16px;font-size:14px;cursor:pointer;margin-right:8px}</style>
        </head><body>
        <h2>${org} — Application Slip</h2>
        <div>Date: ${dateStr}</div>
        <table>
          <tr><td><b>Full Name</b></td><td>${name}</td></tr>
          <tr><td><b>Course / Subject</b></td><td>${course}</td></tr>
          <tr><td><b>WhatsApp</b></td><td>${phone || "-"}</td></tr>
          <tr><td><b>Previous School</b></td><td>${school}</td></tr>
          <tr><td><b>Grade / Qualification</b></td><td>${qual}</td></tr>
          <tr><td><b>Address</b></td><td>${addr}</td></tr>
        </table>
        <button class="btn" onclick="window.print()">Save as PDF / Print</button>
        <a class="btn" href="${waUrl}" target="_blank" rel="noopener">Send via WhatsApp</a>
        </body></html>
      `);
      printWin.document.close();
    }

    window.open(waUrl, "_blank", "noopener");
  }

  function initExtras() {
    hideNonMasterOrgGenerators();
    setTimeout(hideNonMasterOrgGenerators, 300);
    setTimeout(hideNonMasterOrgGenerators, 1000);
  }

  document.addEventListener("DOMContentLoaded", initExtras);
  window.addEventListener("load", initExtras);

  return {
    isMasterSuranga,
    hideNonMasterOrgGenerators,
    shareApplicationPdfToWhatsApp
  };
})();
