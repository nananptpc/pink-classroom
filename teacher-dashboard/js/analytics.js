(function () {
  "use strict";

  var chartRefs = {};
  function destroyChart(key) { if (chartRefs[key]) { chartRefs[key].destroy(); delete chartRefs[key]; } }

  var STOPWORDS = ("là và của có không bị bạn mình thì rất khi cho những một các để trong" +
    " này nên hay cũng đã sẽ nhiều ít hơn hoặc nhưng vì nếu lúc lắm quá nữa về như").split(" ");

  function renderKeywords(data, field, elId, field2) {
    var freq = {};
    data.forEach(function (d) {
      [d[field], field2 ? d[field2] : ""].forEach(function (text) {
        if (!text) return;
        text.toLowerCase().split(/[\s,.!?;:()'"]+/).forEach(function (w) {
          w = w.trim();
          if (w.length < 2 || STOPWORDS.indexOf(w) > -1) return;
          freq[w] = (freq[w] || 0) + 1;
        });
      });
    });
    var top = Object.keys(freq).map(function (k) { return [k, freq[k]]; })
      .sort(function (a, b) { return b[1] - a[1]; }).slice(0, 8);
    var ul = document.getElementById(elId);
    ul.innerHTML = top.length ? top.map(function (t) {
      return "<li><span>" + PinkEscapeHtml(t[0]) + "</span><b>" + t[1] + "</b></li>";
    }).join("") : '<li style="opacity:.6;">Chưa đủ dữ liệu</li>';
  }

  function render() {
    var data = window.PinkDashboardState.data;
    var satLabels = ["😭 1", "😕 2", "😐 3", "😊 4", "😍 5"];
    var satCounts = [1, 2, 3, 4, 5].map(function (v) { return data.filter(function (d) { return d.satisfaction === v; }).length; });
    var undCounts = [1, 2, 3, 4, 5].map(function (v) { return data.filter(function (d) { return d.understand === v; }).length; });
    var speedLabels = ["Quá nhanh", "Hơi nhanh", "Vừa phải", "Hơi chậm", "Quá chậm"];
    var speedCounts = speedLabels.map(function (s) { return data.filter(function (d) { return d.speed === s; }).length; });
    var likeLabels = ["Cách giải thích", "Ví dụ minh họa", "Hoạt động/trò chơi", "Bài tập thực hành", "Nội dung bài học", "Khác"];
    var likeKeys = ["Cách giáo viên giải thích", "Ví dụ minh họa", "Hoạt động và trò chơi", "Bài tập thực hành", "Nội dung bài học", "Khác"];
    var likeCounts = likeKeys.map(function (k) { return data.filter(function (d) { return (d.liked || []).indexOf(k) > -1; }).length; });

    var palette = ["#EFA8BE", "#D9799B", "#F5C6D6", "#FCE4EC", "#c97b96"];

    destroyChart("sat");
    chartRefs.sat = new Chart(document.getElementById("chartSatisfaction"), {
      type: "bar",
      data: { labels: satLabels, datasets: [{ data: satCounts, backgroundColor: palette }] },
      options: { plugins: { legend: { display: false } }, scales: { y: { beginAtZero: true, ticks: { precision: 0 } } } }
    });
    destroyChart("und");
    chartRefs.und = new Chart(document.getElementById("chartUnderstand"), {
      type: "bar",
      data: { labels: ["1★", "2★", "3★", "4★", "5★"], datasets: [{ data: undCounts, backgroundColor: palette }] },
      options: { plugins: { legend: { display: false } }, scales: { y: { beginAtZero: true, ticks: { precision: 0 } } } }
    });
    destroyChart("speed");
    chartRefs.speed = new Chart(document.getElementById("chartSpeed"), {
      type: "pie",
      data: { labels: speedLabels, datasets: [{ data: speedCounts, backgroundColor: palette }] },
      options: { plugins: { legend: { position: "bottom", labels: { boxWidth: 10, font: { size: 10 } } } } }
    });
    destroyChart("like");
    chartRefs.like = new Chart(document.getElementById("chartLike"), {
      type: "bar",
      data: { labels: likeLabels, datasets: [{ data: likeCounts, backgroundColor: palette }] },
      options: { indexAxis: "y", plugins: { legend: { display: false } }, scales: { x: { beginAtZero: true, ticks: { precision: 0 } } } }
    });

    renderKeywords(data, "difficulty", "kwDifficulty");
    renderKeywords(data, "suggestImprove", "kwSuggest", "suggestNext");
  }

  window.PinkAnalytics = { render: render };
})();
