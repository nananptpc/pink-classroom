(function () {
  "use strict";

  var state = {
    data: [],
    cfg: { classes: ["HSK1", "HSK2", "HSK3", "HSK4", "HSK5"], requireName: false, defaultFreeQuestion: "" },
    loaded: false
  };
  window.PinkDashboardState = state; // dùng chung cho analytics.js / qr-generator.js

  var statusBanner = document.getElementById("statusBanner");
  function showBanner(msg, isError) {
    statusBanner.textContent = msg;
    statusBanner.style.display = "block";
    statusBanner.className = "banner" + (isError ? " error" : "");
  }
  function hideBanner() { statusBanner.style.display = "none"; }

  function escapeHtml(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  window.PinkEscapeHtml = escapeHtml;

  /* ================= initial load ================= */

  function reloadAll() {
    if (!PinkAPI.isConfigured()) {
      showBanner("⚠️ Chưa cấu hình kết nối backend. Vui lòng dán URL Google Apps Script Web App vào file js/config.js (xem README.md).", true);
      return;
    }
    Promise.all([PinkAPI.getConfig(), PinkAPI.listFeedback()]).then(function (results) {
      var cfgRes = results[0], listRes = results[1];
      if (cfgRes && cfgRes.success) state.cfg = cfgRes.data;
      if (listRes && listRes.success) state.data = listRes.data;
      state.loaded = true;
      hideBanner();
      fillClassFilters();
      refreshOverview();
      renderTable();
      if (document.getElementById("pane-config").style.display !== "none") renderConfig();
    }).catch(function () {
      showBanner("⚠️ Không kết nối được máy chủ. Kiểm tra lại URL trong js/config.js và đường truyền mạng.", true);
    });
  }

  document.getElementById("refreshBtn").addEventListener("click", reloadAll);
  reloadAll();

  /* ================= tabs ================= */

  document.querySelectorAll(".tab-btn").forEach(function (btn) {
    btn.addEventListener("click", function () {
      document.querySelectorAll(".tab-btn").forEach(function (b) { b.classList.remove("active"); });
      document.querySelectorAll(".tab-pane").forEach(function (p) { p.style.display = "none"; });
      btn.classList.add("active");
      document.getElementById("pane-" + btn.dataset.tab).style.display = "block";
      if (btn.dataset.tab === "analytics" && window.PinkAnalytics) window.PinkAnalytics.render();
      if (btn.dataset.tab === "manage") renderTable();
      if (btn.dataset.tab === "config") renderConfig();
      if (btn.dataset.tab === "qr" && window.PinkQrGenerator) window.PinkQrGenerator.onShow();
    });
  });

  /* ================= overview ================= */

  function fillClassFilters() {
    var filterClass = document.getElementById("filterClass");
    var cur = filterClass.value;
    filterClass.innerHTML = '<option value="">Tất cả lớp</option>';
    state.cfg.classes.forEach(function (c) {
      var o = document.createElement("option"); o.value = c; o.textContent = c; filterClass.appendChild(o);
    });
    if (cur) filterClass.value = cur;
  }

  function refreshOverview() {
    var data = state.data;
    var structuredData = data.filter(function (d) { return !d.freeMode; });
    document.getElementById("statTotal").textContent = data.length;
    document.getElementById("statStudents").textContent = new Set(data.map(function (d) { return d.name; })).size;
    if (structuredData.length) {
      var avgSat = (structuredData.reduce(function (s, d) { return s + (d.satisfaction || 0); }, 0) / structuredData.length).toFixed(1);
      var avgUnd = (structuredData.reduce(function (s, d) { return s + (d.understand || 0); }, 0) / structuredData.length).toFixed(1);
      var positive = structuredData.filter(function (d) { return d.satisfaction >= 4; }).length;
      document.getElementById("statSatisfaction").textContent = avgSat;
      document.getElementById("statUnderstand").textContent = avgUnd;
      document.getElementById("statPositive").textContent = Math.round(positive / structuredData.length * 100) + "%";
    } else {
      document.getElementById("statSatisfaction").textContent = "–";
      document.getElementById("statUnderstand").textContent = "–";
      document.getElementById("statPositive").textContent = "–";
    }
    document.getElementById("emptyState").style.display = data.length ? "none" : "block";
  }

  /* ================= feedback management ================= */

  function renderTable() {
    var data = state.data;
    var search = document.getElementById("searchName").value.trim().toLowerCase();
    var fClass = document.getElementById("filterClass").value;
    var fDate = document.getElementById("filterDate").value;
    var fTopic = document.getElementById("filterTopic").value.trim().toLowerCase();

    var filtered = data.filter(function (d) {
      if (search && !(d.name || "").toLowerCase().includes(search)) return false;
      if (fClass && d.className !== fClass) return false;
      if (fDate && d.lessonDate !== fDate) return false;
      if (fTopic && !(d.topic || "").toLowerCase().includes(fTopic)) return false;
      return true;
    }).sort(function (a, b) { return new Date(b.timestamp) - new Date(a.timestamp); });

    var tbody = document.getElementById("feedbackTbody");
    tbody.innerHTML = "";
    if (!filtered.length) {
      tbody.innerHTML = '<tr><td colspan="7" style="text-align:center;opacity:.6;">Không có dữ liệu phù hợp.</td></tr>';
      return;
    }
    var emojiMap = { 5: "😍", 4: "😊", 3: "😐", 2: "😕", 1: "😭" };
    filtered.forEach(function (d) {
      var tr = document.createElement("tr");
      var topicDisplay = d.freeMode ? ("✏️ " + (d.freeQuestion || "Câu hỏi tự do")) : (d.topic || "—");
      var satDisplay = d.freeMode ? "—" : (emojiMap[d.satisfaction] || "");
      var undDisplay = d.freeMode ? "—" : "★".repeat(d.understand || 0);
      tr.innerHTML =
        "<td>" + new Date(d.timestamp).toLocaleString("vi-VN") + "</td>" +
        "<td>" + escapeHtml(d.name) + "</td>" +
        "<td>" + escapeHtml(d.className) + "</td>" +
        "<td>" + escapeHtml(topicDisplay) + "</td>" +
        "<td>" + satDisplay + "</td>" +
        "<td>" + undDisplay + "</td>" +
        '<td><button class="link-btn" data-id="' + d.id + '">Xem</button></td>';
      tbody.appendChild(tr);
    });
    tbody.querySelectorAll(".link-btn").forEach(function (b) {
      b.addEventListener("click", function () { showDetail(b.dataset.id); });
    });
  }
  ["searchName", "filterClass", "filterDate", "filterTopic"].forEach(function (id) {
    document.getElementById(id).addEventListener("input", renderTable);
    document.getElementById(id).addEventListener("change", renderTable);
  });

  function row(label, val) {
    return '<div class="row"><b>' + label + '</b>' + escapeHtml(String(val)) + '</div>';
  }
  function showDetail(id) {
    var d = state.data.find(function (x) { return x.id === id; });
    if (!d) return;
    var body = document.getElementById("modalBody");
    if (d.freeMode) {
      body.innerHTML =
        row("Học sinh", d.name) + row("Lớp", d.className) + row("Ngày học", d.lessonDate) +
        row("Câu hỏi", d.freeQuestion || "—") +
        row("Trả lời", d.freeAnswer || "—");
    } else {
      body.innerHTML =
        row("Học sinh", d.name) + row("Lớp", d.className) + row("Ngày học", d.lessonDate) +
        row("Chủ đề", d.topic || "—") +
        row("Cảm nhận", d.satisfaction + "/5") + row("Hiểu bài", d.understand + "/5 sao") +
        row("Tốc độ giảng dạy", d.speed) +
        row("Thích nhất", (d.liked || []).join(", ") || "—") +
        row("Khó khăn", d.difficulty || "—") +
        row("Đề xuất cải thiện", d.suggestImprove || "—") +
        row("Đề xuất buổi sau", d.suggestNext || "—") +
        row("Lời nhắn 💌", d.message || "—");
    }
    document.getElementById("modalBg").classList.add("show");
  }
  document.getElementById("closeModalBtn").addEventListener("click", function () {
    document.getElementById("modalBg").classList.remove("show");
  });

  document.getElementById("exportCsvBtn").addEventListener("click", function () {
    var data = state.data;
    if (!data.length) { alert("Chưa có dữ liệu để xuất."); return; }
    var headers = ["Thời gian", "Học sinh", "Lớp", "Ngày học", "Chủ đề", "Cảm nhận(1-5)", "Hiểu bài(1-5)", "Tốc độ", "Thích nhất", "Khó khăn", "Đề xuất cải thiện", "Đề xuất buổi sau", "Lời nhắn", "Câu hỏi tự do", "Trả lời tự do"];
    var rows = data.map(function (d) {
      return [d.timestamp, d.name, d.className, d.lessonDate, d.topic, d.satisfaction, d.understand, d.speed,
      (d.liked || []).join(" | "), d.difficulty, d.suggestImprove, d.suggestNext, d.message,
        d.freeQuestion || "", d.freeAnswer || ""];
    });
    var csv = "﻿" + [headers].concat(rows).map(function (r) {
      return r.map(function (c) { return '"' + String(c == null ? "" : c).replace(/"/g, '""') + '"'; }).join(",");
    }).join("\r\n");
    var blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    var a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "pink-classroom-feedback-" + new Date().toISOString().slice(0, 10) + ".csv";
    document.body.appendChild(a);
    a.click();
    a.remove();
  });

  /* ================= config tab ================= */

  function renderConfig() {
    document.getElementById("requireNameCfg").checked = !!state.cfg.requireName;
    document.getElementById("defaultFreeQuestionInput").value = state.cfg.defaultFreeQuestion || "";
    var box = document.getElementById("classTagList");
    box.innerHTML = "";
    state.cfg.classes.forEach(function (c, i) {
      var span = document.createElement("span");
      span.className = "chip sel";
      span.style.marginRight = "6px"; span.style.marginBottom = "6px"; span.style.display = "inline-flex";
      span.innerHTML = escapeHtml(c) + '<span class="tag-del" data-i="' + i + '">✕</span>';
      box.appendChild(span);
    });
    box.querySelectorAll(".tag-del").forEach(function (x) {
      x.addEventListener("click", function () {
        state.cfg.classes.splice(parseInt(x.dataset.i, 10), 1);
        persistConfig();
      });
    });
  }

  function persistConfig() {
    PinkAPI.saveConfig(state.cfg).then(function (res) {
      if (res && res.success) {
        state.cfg = res.data;
        renderConfig();
        fillClassFilters();
      } else {
        alert("Không lưu được cấu hình: " + (res && res.error ? res.error : "lỗi không xác định"));
      }
    }).catch(function () {
      alert("Không kết nối được máy chủ để lưu cấu hình.");
    });
  }

  document.getElementById("addClassBtn").addEventListener("click", function () {
    var inp = document.getElementById("newClassInput");
    var v = inp.value.trim();
    if (!v) return;
    if (state.cfg.classes.indexOf(v) === -1) state.cfg.classes.push(v);
    inp.value = "";
    persistConfig();
  });
  document.getElementById("requireNameCfg").addEventListener("change", function (e) {
    state.cfg.requireName = e.target.checked;
    persistConfig();
  });
  document.getElementById("defaultFreeQuestionInput").addEventListener("change", function (e) {
    state.cfg.defaultFreeQuestion = e.target.value;
    persistConfig();
  });
})();
