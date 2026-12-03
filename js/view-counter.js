(function () {
  var root = document.documentElement;
  if (root.dataset.prod !== "1") return;

  var endpoint = root.dataset.viewEndpoint || "";
  if (!endpoint || /bot|crawler|spider|slurp/i.test(navigator.userAgent)) return;

  var uidKey = "wb-blog-view-id";
  var uid = "";
  try {
    uid = localStorage.getItem(uidKey) || "";
  } catch (e) {}

  if (!uid || !/^[A-Za-z0-9_-]{16,64}$/.test(uid)) {
    if (window.crypto && crypto.randomUUID) {
      uid = crypto.randomUUID().replace(/-/g, "").slice(0, 32);
    } else if (window.crypto && crypto.getRandomValues) {
      var bytes = new Uint8Array(16);
      crypto.getRandomValues(bytes);
      uid = Array.prototype.map
        .call(bytes, function (b) {
          return ("0" + b.toString(16)).slice(-2);
        })
        .join("");
    } else {
      return;
    }
    try {
      localStorage.setItem(uidKey, uid);
    } catch (e) {}
  }

  var path = location.pathname.replace(/\/index\.html$/, "/").replace(/\/+$/, "") + "/";
  var fmt = new Intl.NumberFormat("zh-CN");

  function put(name, value) {
    var nodes = document.querySelectorAll('[data-view-count="' + name + '"]');
    for (var i = 0; i < nodes.length; i++) {
      nodes[i].textContent = fmt.format(value);
    }
  }

  fetch(endpoint, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ path: path, uid: uid }),
    keepalive: true,
  })
    .then(function (res) {
      if (!res.ok) throw new Error("counter request failed");
      return res.json();
    })
    .then(function (data) {
      if (!data || !data.ok || !data.page || !data.site) {
        throw new Error("counter payload invalid");
      }
      put("page", data.page.pv);
      put("site", data.site.pv);
      put("today", data.site.today);
      put("uv", data.site.uv);
      var wrappers = document.querySelectorAll("[data-view-counter]");
      for (var i = 0; i < wrappers.length; i++) wrappers[i].hidden = false;
    })
    .catch(function () {
      var wrappers = document.querySelectorAll("[data-view-counter]");
      for (var i = 0; i < wrappers.length; i++) wrappers[i].hidden = true;
    });
})();
