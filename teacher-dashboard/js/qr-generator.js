(function () {
  "use strict";

  var LS_URL_KEY = "pinkClassroom_studentFormUrl";
  var currentQrUrl = "";

  var urlInput = document.getElementById("studentFormUrlInput");
  var urlSaved = localStorage.getItem(LS_URL_KEY) || "";
  urlInput.value = urlSaved;

  function getStudentFormUrl() {
    return (urlInput.value || "").trim().replace(/\/+$/, "");
  }

  urlInput.addEventListener("change", function () {
    localStorage.setItem(LS_URL_KEY, urlInput.value.trim());
    refreshUrlNotice();
  });

  function refreshUrlNotice() {
    var notice = document.getElementById("qrUrlNotice");
    var genBtn = document.getElementById("genQrBtn");
    if (!getStudentFormUrl()) {
      notice.style.display = "block";
      notice.className = "banner error";
      notice.textContent = "⚠️ Bạn chưa cấu hình URL trang feedback học sinh đã triển khai (ví dụ: https://ten-mien-cua-ban.com/student-form/). Vui lòng nhập ở trên trước khi tạo mã QR — hệ thống sẽ không tạo mã QR giả.";
      genBtn.disabled = true;
      document.getElementById("qrPreviewBox").style.display = "none";
      document.getElementById("qrLinkBox").style.display = "none";
      ["copyLinkBtn", "dlPngBtn", "dlSvgBtn", "printBtn"].forEach(function (id) {
        document.getElementById(id).style.display = "none";
      });
    } else {
      notice.style.display = "none";
      genBtn.disabled = false;
    }
  }

  function fillClassSelect() {
    var sel = document.getElementById("qrClass");
    var cur = sel.value;
    sel.innerHTML = "";
    window.PinkDashboardState.cfg.classes.forEach(function (c) {
      var o = document.createElement("option"); o.value = c; o.textContent = c; sel.appendChild(o);
    });
    if (cur) sel.value = cur;
  }

  document.getElementById("qrDate").value = new Date().toISOString().slice(0, 10);

  document.getElementById("qrMode").addEventListener("change", function (e) {
    var isFree = e.target.value === "free";
    document.getElementById("qrFreeQuestionField").style.display = isFree ? "block" : "none";
    if (isFree && !document.getElementById("qrFreeQuestion").value.trim()) {
      document.getElementById("qrFreeQuestion").value = window.PinkDashboardState.cfg.defaultFreeQuestion || "";
    }
  });

  document.getElementById("genQrBtn").addEventListener("click", function () {
    var base = getStudentFormUrl();
    if (!base) { refreshUrlNotice(); return; }

    var cls = document.getElementById("qrClass").value;
    var topic = document.getElementById("qrTopic").value.trim();
    var date = document.getElementById("qrDate").value;
    var mode = document.getElementById("qrMode").value;
    if (!cls) { alert("Vui lòng chọn lớp."); return; }

    var qs = new URLSearchParams();
    qs.set("class", cls);
    if (date) qs.set("date", date);
    if (mode === "free") {
      qs.set("mode", "free");
      qs.set("question", document.getElementById("qrFreeQuestion").value.trim() || window.PinkDashboardState.cfg.defaultFreeQuestion || "");
    } else if (topic) {
      qs.set("topic", topic);
    }
    currentQrUrl = base + "/?" + qs.toString();

    document.getElementById("qrLinkBox").style.display = "block";
    document.getElementById("qrLinkBox").textContent = currentQrUrl;
    document.getElementById("qrPreviewBox").style.display = "block";
    document.getElementById("qrPreviewClass").textContent = cls;
    document.getElementById("qrPreviewTopic").textContent = topic || "";
    ["copyLinkBtn", "dlPngBtn", "dlSvgBtn", "printBtn"].forEach(function (id) {
      document.getElementById(id).style.display = "inline-block";
    });

    var canvas = document.getElementById("qrCanvas");
    QRCode.toCanvas(canvas, currentQrUrl, { width: 200, margin: 1, color: { dark: "#59434C", light: "#FFFFFF" } }, function (err) {
      if (err) console.error(err);
    });
  });

  document.getElementById("copyLinkBtn").addEventListener("click", function () {
    navigator.clipboard.writeText(currentQrUrl).then(function () {
      alert("Đã sao chép đường dẫn!");
    }).catch(function () { alert(currentQrUrl); });
  });

  document.getElementById("dlPngBtn").addEventListener("click", function () {
    var canvas = document.getElementById("qrCanvas");
    var a = document.createElement("a");
    a.href = canvas.toDataURL("image/png");
    a.download = "qr-" + document.getElementById("qrClass").value + ".png";
    document.body.appendChild(a);
    a.click();
    a.remove();
  });

  document.getElementById("dlSvgBtn").addEventListener("click", function () {
    QRCode.toString(currentQrUrl, { type: "svg", margin: 1, color: { dark: "#59434C", light: "#FFFFFF" } }, function (err, svg) {
      if (err) { console.error(err); return; }
      var blob = new Blob([svg], { type: "image/svg+xml" });
      var a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = "qr-" + document.getElementById("qrClass").value + ".svg";
      document.body.appendChild(a);
      a.click();
      a.remove();
    });
  });

  document.getElementById("printBtn").addEventListener("click", function () {
    var area = document.getElementById("printArea");
    var canvas = document.getElementById("qrCanvas");
    area.innerHTML =
      '<div style="text-align:center;padding:60px;">' +
      '<h2 style="font-family:\'American Typewriter\',serif;">' + PinkEscapeHtml(document.getElementById("qrClass").value) + " — " + PinkEscapeHtml(document.getElementById("qrTopic").value || "") + '</h2>' +
      '<img src="' + canvas.toDataURL("image/png") + '" style="width:300px;height:300px;margin:30px 0;">' +
      '<p>Quét mã để gửi feedback buổi học ♡</p></div>';
    area.style.display = "block";
    window.print();
    area.style.display = "none";
  });

  window.PinkQrGenerator = {
    onShow: function () {
      fillClassSelect();
      refreshUrlNotice();
    }
  };

  refreshUrlNotice();
})();
