(function () {
  "use strict";

  var API_URL = window.PINK_CLASSROOM_API_URL || "";
  var API_NOT_CONFIGURED = !API_URL || API_URL.indexOf("PASTE_YOUR_APPS_SCRIPT") === 0;

  var params = new URLSearchParams(location.search);
  var todayStr = new Date().toISOString().slice(0, 10);

  /* ================= API helpers ================= */

  function apiGet(action) {
    return fetch(API_URL + "?action=" + encodeURIComponent(action), { method: "GET" })
      .then(function (res) { return res.json(); });
  }

  function apiPost(action, data) {
    // Dùng Content-Type: text/plain để tránh CORS preflight (Apps Script Web App
    // không hỗ trợ OPTIONS preflight mặc định).
    return fetch(API_URL, {
      method: "POST",
      headers: { "Content-Type": "text/plain;charset=utf-8" },
      body: JSON.stringify({ action: action, data: data })
    }).then(function (res) { return res.json(); });
  }

  /* ================= config banner ================= */

  var banner = document.getElementById("statusBanner");
  function showBanner(msg, isError) {
    banner.textContent = msg;
    banner.style.display = "block";
    banner.className = "banner" + (isError ? " error" : "");
  }
  function hideBanner() { banner.style.display = "none"; }

  if (API_NOT_CONFIGURED) {
    showBanner("⚠️ Chưa cấu hình kết nối backend. Vui lòng dán URL Google Apps Script Web App vào file js/config.js (xem README.md).", true);
  }

  /* ================= DOM refs ================= */

  var feedbackForm = document.getElementById("feedbackForm");
  var classSelect = document.getElementById("classSelect");
  var lessonDate = document.getElementById("lessonDate");
  var lessonTopic = document.getElementById("lessonTopic");
  var studentName = document.getElementById("studentName");
  var anonCheck = document.getElementById("anonCheck");
  var nameReqMark = document.getElementById("nameReqMark");

  var formModeSwitch = document.getElementById("formModeSwitch");
  var btnFullForm = document.getElementById("btnFullForm");
  var btnFreeForm = document.getElementById("btnFreeForm");

  var submitBtn = document.getElementById("submitBtn");
  var submitLabel = document.getElementById("submitLabel");
  var submitError = document.getElementById("submitError");
  var successOverlay = document.getElementById("successOverlay");

  var cfg = { classes: ["HSK1", "HSK2", "HSK3", "HSK4", "HSK5"], requireName: false, defaultFreeQuestion: "" };
  var formMode = "full";
  var freeQuestionText = "";

  /* ================= load config from backend ================= */

  function fillClassSelect() {
    classSelect.innerHTML = "";
    cfg.classes.forEach(function (c) {
      var o = document.createElement("option");
      o.value = c; o.textContent = c;
      classSelect.appendChild(o);
    });
    if (params.get("class")) classSelect.value = params.get("class");
  }

  function initFromConfig() {
    fillClassSelect();
    nameReqMark.style.display = cfg.requireName ? "inline" : "none";
    freeQuestionText = cfg.defaultFreeQuestion;

    if (params.get("mode") === "free") {
      freeQuestionText = params.get("question") || freeQuestionText;
      formModeSwitch.style.display = "none";
      setFormMode("free");
    } else {
      setFormMode("full");
    }
  }

  if (!API_NOT_CONFIGURED) {
    apiGet("config").then(function (res) {
      if (res && res.success) {
        cfg = res.data;
        hideBanner();
      } else {
        showBanner("⚠️ Không tải được cấu hình từ máy chủ. Dùng danh sách lớp mặc định tạm thời.", true);
      }
      initFromConfig();
    }).catch(function () {
      showBanner("⚠️ Không kết nối được máy chủ. Kiểm tra lại URL trong js/config.js và đường truyền mạng.", true);
      initFromConfig();
    });
  } else {
    initFromConfig();
  }

  /* ================= prefill from QR query params ================= */

  lessonDate.value = params.get("date") || todayStr;
  if (params.get("topic")) lessonTopic.value = params.get("topic");

  /* ================= full / free mode toggle ================= */

  function setFormMode(mode) {
    formMode = mode;
    var isFree = mode === "free";
    document.getElementById("structuredCardB").style.display = isFree ? "none" : "block";
    document.getElementById("structuredCardC").style.display = isFree ? "none" : "block";
    document.getElementById("freeQuestionCard").style.display = isFree ? "block" : "none";
    document.getElementById("f-topic").style.display = isFree ? "none" : "block";
    btnFullForm.classList.toggle("active", !isFree);
    btnFreeForm.classList.toggle("active", isFree);
    if (isFree) document.getElementById("freeQuestionLabel").textContent = freeQuestionText;
  }
  btnFullForm.addEventListener("click", function () { setFormMode("full"); });
  btnFreeForm.addEventListener("click", function () { setFormMode("free"); });

  /* ================= structured question widgets ================= */

  var selQ1 = null, selStars = 0, selQ3 = null, selQ4 = [];

  document.querySelectorAll("#q1Grid .emoji-opt").forEach(function (el) {
    el.addEventListener("click", function () {
      document.querySelectorAll("#q1Grid .emoji-opt").forEach(function (x) { x.classList.remove("sel"); });
      el.classList.add("sel"); selQ1 = el.dataset.v;
      clearInvalid("f-q1");
    });
  });

  var starEls = document.querySelectorAll("#starRow .star");
  starEls.forEach(function (s) {
    s.addEventListener("click", function () {
      selStars = parseInt(s.dataset.v, 10);
      paintStars();
      clearInvalid("f-q2");
    });
  });
  function paintStars() {
    starEls.forEach(function (s) { s.classList.toggle("on", parseInt(s.dataset.v, 10) <= selStars); });
  }

  document.querySelectorAll("#q3Grid .speed-opt").forEach(function (el) {
    el.addEventListener("click", function () {
      document.querySelectorAll("#q3Grid .speed-opt").forEach(function (x) { x.classList.remove("sel"); });
      el.classList.add("sel"); selQ3 = el.dataset.v;
      clearInvalid("f-q3");
    });
  });

  document.querySelectorAll("#q4Chips .chip").forEach(function (el) {
    el.addEventListener("click", function () {
      el.classList.toggle("sel");
      var v = el.dataset.v;
      var idx = selQ4.indexOf(v);
      if (el.classList.contains("sel") && idx === -1) selQ4.push(v);
      if (!el.classList.contains("sel") && idx > -1) selQ4.splice(idx, 1);
    });
  });

  anonCheck.addEventListener("change", function () {
    studentName.disabled = anonCheck.checked;
    if (anonCheck.checked) studentName.value = "";
    clearInvalid("f-name");
  });

  function markInvalid(id) { document.getElementById(id).classList.add("invalid"); }
  function clearInvalid(id) { document.getElementById(id).classList.remove("invalid"); }

  /* ================= submit ================= */

  var submitting = false;
  feedbackForm.addEventListener("submit", function (e) {
    e.preventDefault();
    if (submitting) return;

    if (API_NOT_CONFIGURED) {
      showBanner("⚠️ Chưa cấu hình kết nối backend nên không thể gửi feedback. Vui lòng liên hệ giáo viên.", true);
      return;
    }

    var ok = true;
    var nameVal = studentName.value.trim();
    if (cfg.requireName && !anonCheck.checked && !nameVal) { markInvalid("f-name"); ok = false; } else clearInvalid("f-name");
    if (!classSelect.value) { markInvalid("f-class"); ok = false; } else clearInvalid("f-class");

    if (formMode === "free") {
      if (!document.getElementById("freeAnswer").value.trim()) { markInvalid("f-freeAnswer"); ok = false; } else clearInvalid("f-freeAnswer");
    } else {
      if (!selQ1) { markInvalid("f-q1"); ok = false; } else clearInvalid("f-q1");
      if (!selStars) { markInvalid("f-q2"); ok = false; } else clearInvalid("f-q2");
      if (!selQ3) { markInvalid("f-q3"); ok = false; } else clearInvalid("f-q3");
    }

    if (!ok) {
      var firstInvalid = document.querySelector(".field.invalid");
      if (firstInvalid) firstInvalid.scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }

    submitting = true;
    submitBtn.classList.add("loading");
    submitBtn.disabled = true;
    submitLabel.textContent = "Đang gửi...";
    submitError.classList.remove("show");

    var isFreeSubmit = formMode === "free";
    var record = {
      id: "fb_" + Date.now() + "_" + Math.random().toString(36).slice(2, 7),
      name: anonCheck.checked ? "Ẩn danh" : (nameVal || "Ẩn danh"),
      className: classSelect.value,
      lessonDate: lessonDate.value,
      topic: isFreeSubmit ? "" : lessonTopic.value.trim(),
      freeMode: isFreeSubmit,
      freeQuestion: isFreeSubmit ? freeQuestionText : "",
      freeAnswer: isFreeSubmit ? document.getElementById("freeAnswer").value.trim() : "",
      satisfaction: isFreeSubmit ? null : parseInt(selQ1, 10),
      understand: isFreeSubmit ? null : selStars,
      speed: isFreeSubmit ? null : selQ3,
      liked: isFreeSubmit ? [] : selQ4.slice(),
      difficulty: isFreeSubmit ? "" : document.getElementById("q5").value.trim(),
      suggestImprove: isFreeSubmit ? "" : document.getElementById("q6").value.trim(),
      suggestNext: isFreeSubmit ? "" : document.getElementById("q7").value.trim(),
      message: isFreeSubmit ? "" : document.getElementById("q8").value.trim()
    };

    apiPost("submitFeedback", record).then(function (res) {
      submitBtn.classList.remove("loading");
      submitBtn.disabled = false;
      submitLabel.textContent = "Gửi feedback ♡";
      submitting = false;
      if (res && res.success) {
        successOverlay.classList.add("show");
        resetForm();
      } else {
        submitError.textContent = "Đã có lỗi khi lưu dữ liệu" + (res && res.error ? (": " + res.error) : "") + ". Vui lòng thử lại.";
        submitError.classList.add("show");
      }
    }).catch(function () {
      submitBtn.classList.remove("loading");
      submitBtn.disabled = false;
      submitLabel.textContent = "Gửi feedback ♡";
      submitting = false;
      submitError.textContent = "Không kết nối được máy chủ. Vui lòng kiểm tra mạng và thử lại.";
      submitError.classList.add("show");
    });
  });

  function resetForm() {
    feedbackForm.reset();
    selQ1 = null; selStars = 0; selQ3 = null; selQ4 = [];
    document.querySelectorAll(".sel").forEach(function (x) { x.classList.remove("sel"); });
    paintStars();
    clearInvalid("f-freeAnswer");
    lessonDate.value = todayStr;
    studentName.disabled = false;
  }

  document.getElementById("closeSuccess").addEventListener("click", function () {
    successOverlay.classList.remove("show");
  });
})();
