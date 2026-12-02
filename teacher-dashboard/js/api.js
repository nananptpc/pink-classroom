/**
 * Lớp gọi API dùng chung cho toàn bộ dashboard.
 * Nói chuyện với Google Apps Script Web App (xem backend/AppsScript/Code.gs).
 */
window.PinkAPI = (function () {
  "use strict";

  var API_URL = window.PINK_CLASSROOM_API_URL || "";
  var NOT_CONFIGURED = !API_URL || API_URL.indexOf("PASTE_YOUR_APPS_SCRIPT") === 0;

  function apiGet(action) {
    return fetch(API_URL + "?action=" + encodeURIComponent(action), { method: "GET" })
      .then(function (res) { return res.json(); });
  }

  function apiPost(action, data) {
    return fetch(API_URL, {
      method: "POST",
      headers: { "Content-Type": "text/plain;charset=utf-8" },
      body: JSON.stringify({ action: action, data: data })
    }).then(function (res) { return res.json(); });
  }

  return {
    isConfigured: function () { return !NOT_CONFIGURED; },
    ping: function () { return apiGet("ping"); },
    getConfig: function () { return apiGet("config"); },
    saveConfig: function (cfg) { return apiPost("saveConfig", cfg); },
    listFeedback: function () { return apiGet("list"); }
  };
})();
