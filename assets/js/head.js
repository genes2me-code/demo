WebFont.load({
  google: {
    families: ["Inter:400,500,600,700", "Plus Jakarta Sans:400,500,600,700"],
  },
});

(() => {
  const documentElement = document.documentElement;
  documentElement.className += " w-mod-js";
  if ("ontouchstart" in window || (window.DocumentTouch && document instanceof DocumentTouch)) {
    documentElement.className += " w-mod-touch";
  }
})();

window.__WF_REVIEW_BRIDGE = {
  siteId: "6a9d0464a0d7718f54d814e6",
  version: "0.3.0",
  marker: "__wf_review_snippet_v1",
  bridgeToken: "wfbt_4f5ba5f267e84c4ab436a4a8ec93aa41",
  reviewSurface: "published-review",
  reviewScriptUrl: "https://validation-worker.createsomething.workers.dev/app-validator/snippet/review.js",
};

window.__WEBFLOW_CURRENCY_SETTINGS = {
  currencyCode: "USD",
  symbol: "$",
  decimal: ".",
  fractionDigits: 2,
  group: ",",
  template:
    '{{wf {"path":"symbol","type":"PlainText"} }} {{wf {"path":"amount","type":"CommercePrice"} }} {{wf {"path":"currencyCode","type":"PlainText"} }}',
  hideDecimalForWholeNumbers: false,
};
