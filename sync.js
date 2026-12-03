window.ITMI_CLOUD = (function () {
  const DEFAULT_EXEC_URL = "https://script.google.com/macros/s/AKfycbwRphHTxZvt1w9NpKDXN_hPU7BAYMFA-1N2JaQde32eZJyjae8ZjfLvJzvsoDgtwVb9/exec";
  const DRIVE_FOLDER_ID = "147ofU0g8_IokHYFvkuOXi9-1wJkQGKf3";
  const FIREBASE_DB_URL = "https://itmi-campus-portal-default-rtdb.asia-southeast1.firebasedatabase.app";

  function getOrg() {
    const p = new URLSearchParams(window.location.search);
    const r = (p.get("org") || "ITMI").trim().toUpperCase().replace(/[^A-Z0-9_-]/g, "");
    return r || "ITMI";
  }

  function cleanFbRoot(raw) {
    return String(raw || FIREBASE_DB_URL || "").trim().replace(/\/+$/, "");
  }

  async function pushData(payload, customExecUrl, customFbUrl) {
    const org = getOrg();
    const fbRoot = cleanFbRoot(customFbUrl);
    const body = Object.assign({ orgCode: org, driveFolderId: DRIVE_FOLDER_ID, firebaseDbUrl: fbRoot }, payload);
    const execUrl = (customExecUrl || DEFAULT_EXEC_URL).trim();

    if (execUrl) {
      const str = JSON.stringify(body);
      fetch(execUrl, { method: "POST", mode: "no-cors", headers: { "Content-Type": "text/plain;charset=utf-8" }, body: str }).catch(() => {});
      try {
        const fb = new URLSearchParams();
        fb.append("org", org);
        fb.append("payload", str);
        fetch(execUrl, { method: "POST", mode: "no-cors", body: fb }).catch(() => {});
      } catch (e) {}
    }

    if (fbRoot) {
      const t = String((payload && payload.type) || "").toUpperCase();
      const idKey = String((payload && payload.id) || Date.now());
      let path = `itmi_system/${org}/events/${idKey}`;

      if (t === "PAPER_LINK" && payload.paperCode) {
        path = `itmi_system/${org}/papers/${String(payload.paperCode).trim()}`;
      } else if (t === "LOCK_STATE" && payload.paperCode) {
        path = `itmi_system/${org}/controls/${String(payload.paperCode).trim()}`;
      } else if (t === "APPLICATION") {
        path = `itmi_system/${org}/applicants/${idKey}`;
      } else if (t === "SCHOOL_APP") {
        path = `itmi_system/${org}/schoolApps/${idKey}`;
      } else if (t === "SUBMISSION") {
        path = `itmi_system/${org}/submissions/${idKey}`;
      } else if (t === "ORG_PROFILE") {
        path = `itmi_system/${org}/profileBundle`;
      } else if (t === "ORG_GALLERY") {
        path = `itmi_system/${org}/gallery`;
      } else if (t === "SCHOOL_FIELDS") {
        path = `itmi_system/${org}/schoolFields`;
      }

      fetch(`${fbRoot}/${path}.json`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      }).catch(() => {});
    }
  }

  function objToArray(val) {
    if (!val) return [];
    if (Array.isArray(val)) return val.filter(Boolean);
    if (typeof val === "object") return Object.values(val).filter(Boolean);
    return [];
  }

  async function pullAll(customExecUrl, customFbUrl) {
    const org = getOrg();
    const execUrl = (customExecUrl || DEFAULT_EXEC_URL).trim();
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
        const res = await fetch(`${fbRoot}/itmi_system/${encodeURIComponent(org)}.json?_t=${Date.now()}`);
        if (res.ok) {
          const d = await res.json();
          if (d) {
            const pb = d.profileBundle || {};
            return {
              ok: true,
              orgCode: org,
              profile: pb.profile || null,
              gallery: objToArray(d.gallery || pb.gallery),
              schoolFields: objToArray(d.schoolFields || pb.schoolFields),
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

  return { getOrg, pushData, pullAll, DEFAULT_EXEC_URL, DRIVE_FOLDER_ID, FIREBASE_DB_URL };
})();
