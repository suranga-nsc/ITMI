window.ITMI_CLOUD = (function () {
  const DEFAULT_EXEC_URL = "https://script.google.com/macros/s/AKfycbyxlP4sS9GnSf6N4fx8JPq2bZsnbaA-W48X2V0boQWzld0zUeeryewhQiZ9hncHVMqP/exec";
  const DRIVE_FOLDER_ID = "147ofU0g8_IokHYFvkuOXi9-1wJkQGKf3";
  const FIREBASE_DB_URL = "https://itmi-campus-portal-default-rtdb.asia-southeast1.firebasedatabase.app";
  const MASTER_OWNER_KEY = "ITMI_MASTER_OWNER_SURANGA";
  const MASTER_OWNER_NAME = "M. A. SURANGA";

  function getOrg() {
    const p = new URLSearchParams(window.location.search);
    const r = (p.get("org") || "ITMI").trim().toUpperCase().replace(/[^A-Z0-9_-]/g, "");
    return r || "ITMI";
  }

  function isMasterSuranga() {
    try {
      return String(localStorage.getItem(MASTER_OWNER_KEY) || "").trim().toUpperCase() === MASTER_OWNER_NAME;
    } catch (e) {
      return false;
    }
  }

  function unlockMasterSuranga() {
    try {
      localStorage.setItem(MASTER_OWNER_KEY, MASTER_OWNER_NAME);
      applyOrgLinkRestriction();
      return true;
    } catch (e) {
      return false;
    }
  }

  function applyOrgLinkRestriction() {
    const allowed = isMasterSuranga();
    document.querySelectorAll("[data-org-generator='true'], .org-link-builder, #orgGeneratorBox").forEach(el => {
      el.style.display = allowed ? "" : "none";
    });
    document.querySelectorAll("div, section").forEach(el => {
      if (el.children.length > 0 && el.children.length <= 10) {
        const txt = (el.innerText || "").trim();
        if (
          txt.includes("වෙනත් ආයතන (Org) Link Generator") ||
          (txt.includes("ආයතන කේතය (Org Code") && txt.includes("Student Portal Link Copy"))
        ) {
          el.style.display = allowed ? "" : "none";
        }
      }
    });
  }

  function shareApplicationPdfToWhatsApp(appRecord, orgCode) {
    const org = orgCode || getOrg();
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
        <style>body{font-family:Arial,sans-serif;padding:28px;color:#111}h2{margin:0 0 12px}table{width:100%;border-collapse:collapse;margin-top:14px}td{border:1px solid #ccc;padding:8px 10px}.btn{margin-top:18px;padding:10px 16px;font-size:14px;cursor:pointer;margin-right:8px;text-decoration:none;display:inline-block}</style>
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

  function cleanFbRoot(raw) {
    return String(raw || FIREBASE_DB_URL || "").trim().replace(/\/+$/, "");
  }

  function objToArray(val) {
    if (!val) return [];
    if (Array.isArray(val)) return val.filter(Boolean);
    if (typeof val === "object") return Object.values(val).filter(Boolean);
    return [];
  }

  function upsertArray(arr, item, maxLen) {
    const list = Array.isArray(arr) ? arr.slice() : [];
    const idx = list.findIndex(x => x && String(x.id) === String(item.id));
    if (idx >= 0) {
      list[idx] = item;
    } else {
      list.unshift(item);
    }
    return list.slice(0, maxLen || 500);
  }

  async function syncBundleArrayToFirebase(fbRoot, org, fieldName, item) {
    try {
      const bRes = await fetch(`${fbRoot}/itmi_system/${encodeURIComponent(org)}/bundle.json?_t=${Date.now()}`);
      const bundle = bRes.ok ? (await bRes.json()) : null;
      const current = bundle && typeof bundle === "object" ? bundle : {};
      current[fieldName] = upsertArray(current[fieldName], item, 500);
      await fetch(`${fbRoot}/itmi_system/${encodeURIComponent(org)}/bundle.json`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(current)
      });
    } catch (e) {}
  }

  async function pushData(payload, customExecUrl, customFbUrl) {
    const org = getOrg();
    const fbRoot = cleanFbRoot(customFbUrl);
    const execUrl = (customExecUrl || DEFAULT_EXEC_URL || "").trim();
    const body = Object.assign({ orgCode: org, driveFolderId: DRIVE_FOLDER_ID, firebaseDbUrl: fbRoot }, payload);

    if (execUrl) {
      const str = JSON.stringify(body);
      fetch(execUrl, {
        method: "POST",
        mode: "no-cors",
        headers: { "Content-Type": "text/plain;charset=utf-8" },
        body: str
      }).catch(() => {});

      try {
        const fb = new URLSearchParams();
        fb.append("org", org);
        fb.append("payload", str);
        fetch(execUrl, {
          method: "POST",
          mode: "no-cors",
          body: fb
        }).catch(() => {});
      } catch (e) {}
    }

    if (fbRoot) {
      const t = String((payload && payload.type) || "").toUpperCase();
      const idKey = String((payload && payload.id) || Date.now());
      const itemWithId = Object.assign({ id: idKey }, payload);

      if (t === "PAPER_LINK" && payload.paperCode) {
        const code = String(payload.paperCode).trim();
        fetch(`${fbRoot}/itmi_system/${org}/papers/${code}.json`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload.paper || payload)
        }).catch(() => {});
      } else if (t === "LOCK_STATE" && payload.paperCode) {
        const code = String(payload.paperCode).trim();
        fetch(`${fbRoot}/itmi_system/${org}/controls/${code}.json`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload.control || payload)
        }).catch(() => {});
      } else if (t === "APPLICATION") {
        await syncBundleArrayToFirebase(fbRoot, org, "applicants", itemWithId);
      } else if (t === "SCHOOL_APP") {
        await syncBundleArrayToFirebase(fbRoot, org, "schoolApps", itemWithId);
      } else if (t === "SUBMISSION") {
        await syncBundleArrayToFirebase(fbRoot, org, "submissions", itemWithId);
      } else if (t === "ORG_PROFILE") {
        try {
          const bRes = await fetch(`${fbRoot}/itmi_system/${encodeURIComponent(org)}/bundle.json?_t=${Date.now()}`);
          const bundle = bRes.ok ? (await bRes.json()) : null;
          const current = bundle && typeof bundle === "object" ? bundle : {};
          if (payload.profile) current.profile = payload.profile;
          if (Array.isArray(payload.gallery)) current.gallery = payload.gallery;
          if (Array.isArray(payload.schoolFields)) current.schoolFields = payload.schoolFields;
          await fetch(`${fbRoot}/itmi_system/${encodeURIComponent(org)}/bundle.json`, {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(current)
          });
        } catch (e) {}
      } else if (t === "ORG_GALLERY" && Array.isArray(payload.gallery)) {
        await syncBundleArrayToFirebase(fbRoot, org, "gallery", payload.gallery);
      }
    }
  }

  async function pullAll(customExecUrl, customFbUrl) {
    const org = getOrg();
    const execUrl = (customExecUrl || DEFAULT_EXEC_URL || "").trim();
    const fbRoot = cleanFbRoot(customFbUrl);

    if (execUrl) {
      try {
        const res = await fetch(`${execUrl}?org=${encodeURIComponent(org)}&_t=${Date.now()}`);
        const json = await res.json();
        if (json && json.ok) return json;
      } catch (e) {}
    }

    if (fbRoot) {
      try {
        const res = await fetch(`${fbRoot}/itmi_system/${encodeURIComponent(org)}/bundle.json?_t=${Date.now()}`);
        if (res.ok) {
          const d = await res.json();
          if (d && typeof d === "object") {
            return {
              ok: true,
              orgCode: org,
              profile: d.profile || null,
              gallery: objToArray(d.gallery),
              schoolFields: objToArray(d.schoolFields),
              applicants: objToArray(d.applicants),
              schoolApps: objToArray(d.schoolApps),
              submissions: objToArray(d.submissions),
              controls: d.controls && typeof d.controls === "object" ? d.controls : {}
            };
          }
        }
      } catch (e) {}
    }

    return null;
  }

  document.addEventListener("DOMContentLoaded", () => {
    applyOrgLinkRestriction();
    setTimeout(applyOrgLinkRestriction, 400);
    setTimeout(applyOrgLinkRestriction, 1200);
  });

  return {
    getOrg,
    pushData,
    pullAll,
    isMasterSuranga,
    unlockMasterSuranga,
    applyOrgLinkRestriction,
    shareApplicationPdfToWhatsApp,
    DEFAULT_EXEC_URL,
    DRIVE_FOLDER_ID,
    FIREBASE_DB_URL
  };
})();
