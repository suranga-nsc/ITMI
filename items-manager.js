(function () {
  const FB_URL = "https://itmi-campus-portal-default-rtdb.asia-southeast1.firebasedatabase.app";

  function getOrg() {
    const p = new URLSearchParams(window.location.search);
    return ((p.get("org") || "ITMI").trim().toUpperCase().replace(/[^A-Z0-9_-]/g, "")) || "ITMI";
  }

  function getKey() {
    return `itmi_shared_db_v6_${getOrg()}`;
  }

  function readDb() {
    try {
      const d = JSON.parse(localStorage.getItem(getKey()) || "{}") || {};
      if (!Array.isArray(d.applicants)) d.applicants = [];
      if (!Array.isArray(d.schoolApps)) d.schoolApps = [];
      if (!Array.isArray(d.submissions)) d.submissions = [];
      if (!Array.isArray(d.itemCategories)) d.itemCategories = [];
      return d;
    } catch (e) {
      return { applicants: [], schoolApps: [], submissions: [], itemCategories: [] };
    }
  }

  async function writeDb(d) {
    try {
      localStorage.setItem(getKey(), JSON.stringify(d));
    } catch (e) {}
    try {
      const org = encodeURIComponent(getOrg());
      await fetch(`${FB_URL.replace(/\/+$/, "")}/itmi_system/${org}/bundle.json`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(d)
      });
    } catch (e) {}
  }

  window.ITMI_DELETE_RECORD = async function (listKey, index) {
    if (!confirm("මෙම record එක මකන්නද?")) return;
    const d = readDb();
    if (!Array.isArray(d[listKey]) || !d[listKey][index]) return;
    d[listKey].splice(index, 1);
    await writeDb(d);
    if (typeof window.renderAllAdmin === "function") window.renderAllAdmin();
    renderManagerPanel();
  };

  window.ITMI_ADD_MAIN_ITEM = async function () {
    const inp = document.getElementById("itmiMainItemInput");
    const name = (inp && inp.value || "").trim();
    if (!name) return;
    const d = readDb();
    if (!d.itemCategories.some(x => x.name.toLowerCase() === name.toLowerCase())) {
      d.itemCategories.push({ id: String(Date.now()), name, subs: [] });
      await writeDb(d);
    }
    if (inp) inp.value = "";
    renderManagerPanel();
  };

  window.ITMI_ADD_SUB_CAT = async function (catIdx) {
    const inp = document.getElementById(`itmiSubInput_${catIdx}`);
    const subName = (inp && inp.value || "").trim();
    if (!subName) return;
    const d = readDb();
    const cat = d.itemCategories[catIdx];
    if (!cat) return;
    if (!Array.isArray(cat.subs)) cat.subs = [];
    if (!cat.subs.includes(subName)) {
      cat.subs.push(subName);
      await writeDb(d);
    }
    if (inp) inp.value = "";
    renderManagerPanel();
  };

  window.ITMI_DEL_MAIN_ITEM = async function (catIdx) {
    if (!confirm("මෙම Item එක සහ එහි Sub-Categories මකන්නද?")) return;
    const d = readDb();
    d.itemCategories.splice(catIdx, 1);
    await writeDb(d);
    renderManagerPanel();
  };

  window.ITMI_DEL_SUB_CAT = async function (catIdx, subIdx) {
    const d = readDb();
    const cat = d.itemCategories[catIdx];
    if (!cat || !Array.isArray(cat.subs)) return;
    cat.subs.splice(subIdx, 1);
    await writeDb(d);
    renderManagerPanel();
  };

  function renderManagerPanel() {
    const host = document.getElementById("itmiItemsSubCatBox");
    if (!host) return;
    const d = readDb();

    const catsHtml = d.itemCategories.length
      ? d.itemCategories.map((c, ci) => {
          const subs = (c.subs || []).map((s, si) =>
            `<span style="display:inline-flex;align-items:center;gap:6px;background:#e2e8f0;padding:4px 8px;border-radius:999px;margin:3px;font-size:0.84rem;">${s}<button type="button" onclick="ITMI_DEL_SUB_CAT(${ci},${si})" style="border:none;background:#dc2626;color:#fff;border-radius:50%;width:18px;height:18px;cursor:pointer;font-size:0.72rem;">x</button></span>`
          ).join("");
          return `
            <div style="border:1px solid #cbd5e1;border-radius:10px;padding:10px;margin-top:8px;background:#fff;">
              <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;">
                <b>${c.name}</b>
                <button type="button" onclick="ITMI_DEL_MAIN_ITEM(${ci})" style="background:#dc2626;color:#fff;border:none;border-radius:6px;padding:4px 8px;cursor:pointer;font-size:0.8rem;">Delete Item</button>
              </div>
              <div style="margin-top:6px;">${subs || "<span style='color:#64748b;font-size:0.82rem;'>Sub-categories නැත</span>"}</div>
              <div style="display:flex;gap:6px;margin-top:8px;">
                <input type="text" id="itmiSubInput_${ci}" placeholder="Sub-category නම..." style="flex:1;padding:7px 10px;border:1px solid #cbd5e1;border-radius:6px;">
                <button type="button" onclick="ITMI_ADD_SUB_CAT(${ci})" style="background:#155e9c;color:#fff;border:none;border-radius:6px;padding:7px 12px;cursor:pointer;font-weight:bold;">+ Sub-Category</button>
              </div>
            </div>
          `;
        }).join("")
      : "<p style='color:#64748b;font-size:0.86rem;'>තවම Items එකතු කර නැත.</p>";

    const makeRows = (arr, listKey, labelFn) => arr.length
      ? arr.map((item, idx) =>
          `<div style="display:flex;justify-content:space-between;align-items:center;padding:6px 8px;border-bottom:1px solid #e2e8f0;font-size:0.86rem;"><span>${idx + 1}. ${labelFn(item)}</span><button type="button" onclick="ITMI_DELETE_RECORD('${listKey}',${idx})" style="background:#dc2626;color:#fff;border:none;border-radius:6px;padding:4px 9px;cursor:pointer;font-weight:bold;">Delete</button></div>`
        ).join("")
      : "<div style='padding:6px;color:#64748b;font-size:0.84rem;'>Records නැත</div>";

    host.innerHTML = `
      <h3 style="margin:0 0 8px;color:#0b4628;">Items & Sub-Categories</h3>
      <div style="display:flex;gap:8px;">
        <input type="text" id="itmiMainItemInput" placeholder="අලුත් Item නම..." style="flex:1;padding:8px 10px;border:1px solid #cbd5e1;border-radius:8px;">
        <button type="button" onclick="ITMI_ADD_MAIN_ITEM()" style="background:#0b4628;color:#fff;border:none;border-radius:8px;padding:8px 14px;cursor:pointer;font-weight:bold;">+ Add Item</button>
      </div>
      ${catsHtml}
      <h4 style="margin:14px 0 6px;color:#155e9c;">තියෙන Details මකන්න (Applicants / School Apps / Results)</h4>
      <div style="background:#fff;border:1px solid #cbd5e1;border-radius:8px;padding:6px;">
        <b>ළමයි (Applicants):</b>
        ${makeRows(d.applicants, "applicants", x => `${x.name || "-"} (${x.subject || "-"})`)}
        <b style="display:block;margin-top:8px;">School Applications:</b>
        ${makeRows(d.schoolApps, "schoolApps", x => `${x.fullName || "-"} (${x.course || "-"})`)}
        <b style="display:block;margin-top:8px;">Results:</b>
        ${makeRows(d.submissions, "submissions", x => `${x.studentName || "-"} - ${x.score || ""}`)}
      </div>
    `;
  }

  function mount() {
    const ws = document.getElementById("adminWorkspace");
    if (!ws || document.getElementById("itmiItemsSubCatBox")) return;
    const div = document.createElement("div");
    div.id = "itmiItemsSubCatBox";
    div.style.cssText = "background:#f8fafc;border:1.5px solid #cbd5e1;border-radius:12px;padding:14px;margin:14px 0;";
    ws.appendChild(div);
    renderManagerPanel();
  }

  document.addEventListener("DOMContentLoaded", () => {
    mount();
    setTimeout(mount, 600);
  });
})();
