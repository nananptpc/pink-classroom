/**
 * PINK CLASSROOM — Student Feedback Portal
 * Backend: Google Apps Script Web App + Google Sheets
 *
 * Cách triển khai: xem README.md ở thư mục gốc, mục "Hướng dẫn kết nối Google Sheets".
 *
 * Luồng dữ liệu:
 *  - Học sinh gửi feedback -> POST { action: "submitFeedback", data: {...} } -> ghi 1 dòng vào sheet "Feedback"
 *  - Dashboard đọc danh sách   -> GET  ?action=list                           -> trả JSON toàn bộ feedback
 *  - Dashboard đọc cấu hình    -> GET  ?action=config                         -> trả JSON { classes, requireName, defaultFreeQuestion }
 *  - Dashboard lưu cấu hình    -> POST { action: "saveConfig", data: {...} }  -> lưu vào Script Properties
 *  - Kiểm tra kết nối          -> GET  ?action=ping                           -> trả { success:true }
 */

var SHEET_NAME = "Feedback";

var HEADERS = [
  "Timestamp", "ID", "Name", "Class", "LessonDate", "Topic",
  "Satisfaction", "Understand", "Speed", "Liked",
  "Difficulty", "SuggestImprove", "SuggestNext", "Message",
  "FreeMode", "FreeQuestion", "FreeAnswer"
];

var DEFAULT_CONFIG = {
  classes: ["HSK1", "HSK2", "HSK3", "HSK4", "HSK5"],
  requireName: false,
  defaultFreeQuestion: "Bạn có điều gì muốn chia sẻ về buổi học hôm nay không?"
};

/* ================= ENTRY POINTS ================= */

function doGet(e) {
  try {
    var action = e.parameter.action;
    if (action === "list") {
      return jsonResponse({ success: true, data: getAllFeedback() });
    }
    if (action === "config") {
      return jsonResponse({ success: true, data: getConfig() });
    }
    if (action === "ping") {
      return jsonResponse({ success: true, message: "Pink Classroom backend đang hoạt động." });
    }
    return jsonResponse({ success: false, error: "Không rõ action: " + action });
  } catch (err) {
    return jsonResponse({ success: false, error: String(err) });
  }
}

function doPost(e) {
  try {
    if (!e.postData || !e.postData.contents) {
      return jsonResponse({ success: false, error: "Thiếu dữ liệu gửi lên." });
    }
    var body = JSON.parse(e.postData.contents);
    if (body.action === "submitFeedback") {
      return handleSubmitFeedback(body.data || {});
    }
    if (body.action === "saveConfig") {
      return handleSaveConfig(body.data || {});
    }
    return jsonResponse({ success: false, error: "Không rõ action: " + body.action });
  } catch (err) {
    return jsonResponse({ success: false, error: String(err) });
  }
}

/* ================= FEEDBACK SHEET ================= */

function getSheet() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = ss.getSheetByName(SHEET_NAME);
  if (!sheet) {
    sheet = ss.insertSheet(SHEET_NAME);
  }
  if (sheet.getLastRow() === 0) {
    sheet.appendRow(HEADERS);
    sheet.setFrozenRows(1);
  }
  return sheet;
}

function handleSubmitFeedback(data) {
  // Validate tối thiểu: phải có lớp học
  if (!data.className) {
    return jsonResponse({ success: false, error: "Thiếu thông tin lớp học." });
  }

  var sheet = getSheet();
  sheet.appendRow([
    new Date(),
    data.id || "",
    data.name || "Ẩn danh",
    data.className || "",
    data.lessonDate || "",
    data.topic || "",
    isNum(data.satisfaction) ? data.satisfaction : "",
    isNum(data.understand) ? data.understand : "",
    data.speed || "",
    Array.isArray(data.liked) ? data.liked.join(" | ") : "",
    data.difficulty || "",
    data.suggestImprove || "",
    data.suggestNext || "",
    data.message || "",
    data.freeMode ? "TRUE" : "FALSE",
    data.freeQuestion || "",
    data.freeAnswer || ""
  ]);

  return jsonResponse({ success: true });
}

function getAllFeedback() {
  var sheet = getSheet();
  var lastRow = sheet.getLastRow();
  if (lastRow < 2) return [];

  var values = sheet.getRange(2, 1, lastRow - 1, HEADERS.length).getValues();
  return values.map(function (r) {
    return {
      timestamp: r[0] instanceof Date ? r[0].toISOString() : String(r[0]),
      id: r[1],
      name: r[2],
      className: r[3],
      lessonDate: r[4] instanceof Date ? formatDate(r[4]) : String(r[4]),
      topic: r[5],
      satisfaction: r[6] === "" ? null : Number(r[6]),
      understand: r[7] === "" ? null : Number(r[7]),
      speed: r[8],
      liked: r[9] ? String(r[9]).split(" | ") : [],
      difficulty: r[10],
      suggestImprove: r[11],
      suggestNext: r[12],
      message: r[13],
      freeMode: r[14] === "TRUE" || r[14] === true,
      freeQuestion: r[15],
      freeAnswer: r[16]
    };
  });
}

/* ================= CONFIG (Script Properties) ================= */

function getConfig() {
  var saved = PropertiesService.getScriptProperties().getProperty("CONFIG");
  if (!saved) return DEFAULT_CONFIG;
  try {
    var parsed = JSON.parse(saved);
    return {
      classes: Array.isArray(parsed.classes) ? parsed.classes : DEFAULT_CONFIG.classes,
      requireName: !!parsed.requireName,
      defaultFreeQuestion: parsed.defaultFreeQuestion || DEFAULT_CONFIG.defaultFreeQuestion
    };
  } catch (e) {
    return DEFAULT_CONFIG;
  }
}

function handleSaveConfig(data) {
  var current = getConfig();
  var merged = {
    classes: Array.isArray(data.classes) ? data.classes : current.classes,
    requireName: typeof data.requireName === "boolean" ? data.requireName : current.requireName,
    defaultFreeQuestion: typeof data.defaultFreeQuestion === "string" ? data.defaultFreeQuestion : current.defaultFreeQuestion
  };
  PropertiesService.getScriptProperties().setProperty("CONFIG", JSON.stringify(merged));
  return jsonResponse({ success: true, data: merged });
}

/* ================= HELPERS ================= */

function jsonResponse(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

function isNum(v) {
  return typeof v === "number" && !isNaN(v);
}

function formatDate(d) {
  var tz = Session.getScriptTimeZone();
  return Utilities.formatDate(d, tz, "yyyy-MM-dd");
}
