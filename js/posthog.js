/* PostHog: analytics essencial do site, sem gravação de sessões nem heatmaps. */
(function(document, window) {
  var posthog = window.posthog = window.posthog || [];
  var sdkReady = false;
  var token = "phc_za2ZPe9RDHrC82AMAKgBfqcGhaSkzQfLZ2rwhgfvH47u";
  var apiHost = "https://us.i.posthog.com";

  if (!posthog.__SV) {
    posthog._i = [];
    posthog.init = function(apiKey, config, name) {
      function stub(target, method) {
        var parts = method.split(".");
        if (parts.length === 2) {
          target = target[parts[0]];
          method = parts[1];
        }
        target[method] = function() {
          target.push([method].concat(Array.prototype.slice.call(arguments, 0)));
        };
      }
      var script = document.createElement("script");
      script.type = "text/javascript";
      script.crossOrigin = "anonymous";
      script.async = true;
      script.src = config.api_host.replace(".i.posthog.com", "-assets.i.posthog.com") + "/static/array.js";
      var first = document.getElementsByTagName("script")[0];
      first.parentNode.insertBefore(script, first);

      var instance = posthog;
      if (name !== undefined) instance = posthog[name] = [];
      instance.people = instance.people || [];
      var methods = "capture identify alias register unregister register_once set_config opt_in_capturing opt_out_capturing has_opted_in_capturing has_opted_out_capturing reset isFeatureEnabled getFeatureFlag getFeatureFlagResult reloadFeatureFlags".split(" ");
      for (var i = 0; i < methods.length; i++) stub(instance, methods[i]);
      posthog._i.push([apiKey, config, name]);
    };
    posthog.__SV = 1;
  }

  function fallbackCapture(event, properties) {
    try {
      var body = {
        api_key: token,
        event: event,
        properties: Object.assign({
          distinct_id: "anonymous-" + (window.crypto && crypto.randomUUID ? crypto.randomUUID() : String(Date.now())),
          "$current_url": location.href,
          "$host": location.host,
          "$lib": "pqi-posthog-fallback"
        }, properties || {})
      };
      if (navigator.sendBeacon) {
        navigator.sendBeacon(apiHost + "/i/v0/e/", new Blob([JSON.stringify(body)], {type: "application/json"}));
      } else {
        fetch(apiHost + "/i/v0/e/", {
          method: "POST",
          keepalive: true,
          headers: {"Content-Type": "application/json"},
          body: JSON.stringify(body)
        }).catch(function(){});
      }
    } catch (e) {}
  }

  posthog.init(token, {
    api_host: apiHost,
    defaults: "2026-08-30",
    autocapture: false,
    capture_pageview: true,
    capture_pageleave: true,
    capture_performance: true,
    disable_session_recording: true,
    enable_heatmaps: false,
    loaded: function(instance) {
      sdkReady = true;
      try { instance.capture("site_loaded", {page_path: location.pathname}); } catch (e) {}
    }
  });

  window.pqiPostHogCapture = function(event, properties) {
    try {
      if (sdkReady && window.posthog && typeof window.posthog.capture === "function") {
        window.posthog.capture(event, properties || {});
      } else {
        fallbackCapture(event, properties);
      }
    } catch (e) {
      fallbackCapture(event, properties);
    }
  };

  setTimeout(function() {
    if (!sdkReady) fallbackCapture("$pageview", {page_path: location.pathname});
  }, 4000);

  document.addEventListener("click", function(ev) {
    var link = ev.target.closest && ev.target.closest("a[href]");
    if (!link) return;
    var match = (link.getAttribute("href") || "").match(/\/p\/(PAL-[0-9]{4,})/i);
    if (match) {
      window.pqiPostHogCapture("presentation_share_click", {
        presentation_id: match[1].toUpperCase(),
        source_path: location.pathname
      });
    }
  });
})(document, window);
