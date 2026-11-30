const fs = require("node:fs");
const path = require("node:path");

const root = __dirname;

function normalizeRoute(route) {
  const normalized = route.replace(/\/+$/, "");
  return normalized || "/";
}

function markCurrentLinks(fragment, route) {
  return fragment.replace(/<a\b[^>]*>/gi, (anchor) => {
    const href = anchor.match(/\bhref\s*=\s*(["'])(.*?)\1/i);
    if (!href) {
      return anchor;
    }

    if (!href[2].startsWith("/") || href[2].startsWith("//")) {
      return anchor;
    }

    let targetRoute;
    try {
      targetRoute = normalizeRoute(new URL(href[2], "http://localhost").pathname);
    } catch {
      return anchor;
    }
    if (targetRoute !== route) {
      return anchor;
    }

    let updated = anchor;
    if (!/\baria-current\s*=/i.test(updated)) {
      updated = updated.replace(/<a\b/i, '<a aria-current="page"');
    }

    const classAttribute = updated.match(/\bclass\s*=\s*(["'])(.*?)\1/i);
    if (classAttribute) {
      const classes = classAttribute[2].split(/\s+/).filter(Boolean);
      if (!classes.includes("w--current")) {
        classes.push("w--current");
      }
      updated = updated.replace(
        classAttribute[0],
        `class=${classAttribute[1]}${classes.join(" ")}${classAttribute[1]}`,
      );
    } else {
      updated = updated.replace(/<a\b/i, '<a class="w--current"');
    }

    return updated;
  });
}

function rewriteLocalUrls(html, basePath) {
  if (!basePath) {
    return html;
  }

  if (!/^\/[a-z0-9._~-]+(?:\/[a-z0-9._~-]+)*$/i.test(basePath)) {
    throw new Error("Base path must be a URL path such as /demo.");
  }

  return html.replace(
    /(\b(?:href|src|action|poster)\s*=\s*)(["'])(\/[^"']*)\2/gi,
    (attribute, prefix, quote, url) => {
      if (url.startsWith("//")) {
        return attribute;
      }

      if (url === basePath || url.startsWith(`${basePath}/`)) {
        return attribute;
      }

      const suffixIndex = url.search(/[?#]/);
      const pathname = suffixIndex === -1 ? url : url.slice(0, suffixIndex);
      const suffix = suffixIndex === -1 ? "" : url.slice(suffixIndex);
      let sitePath = pathname;

      if (pathname !== "/" && !path.posix.extname(pathname)) {
        const pagePath = path.join(root, `${pathname.slice(1)}.html`);
        if (fs.existsSync(pagePath)) {
          sitePath += ".html";
        }
      }

      return `${prefix}${quote}${basePath}${sitePath}${suffix}${quote}`;
    },
  );
}

function renderPage(html, route, basePath = "") {
  const pageId = html.match(/<html\b[^>]*\bdata-wf-page="([^"]+)"/i)?.[1];
  if (!pageId) {
    throw new Error("Page is missing its Webflow page ID.");
  }

  const headerTemplate = fs.readFileSync(path.join(root, "partials", "header.html"), "utf8");
  const footerTemplate = fs.readFileSync(path.join(root, "partials", "footer.html"), "utf8");
  const header = markCurrentLinks(headerTemplate.replace(/\{\{WF_PAGE_ID\}\}/g, pageId), route);
  const footer = markCurrentLinks(footerTemplate.replace(/\{\{WF_PAGE_ID\}\}/g, pageId), route);

  if (!html.includes("<!-- SHARED_HEADER -->") || !html.includes("<!-- SHARED_FOOTER -->")) {
    throw new Error("Page is missing a shared header or footer placeholder.");
  }

  const renderedHtml = html
    .replace("<!-- SHARED_HEADER -->", header)
    .replace("<!-- SHARED_FOOTER -->", footer)
    .replace(
      /\bdata-node-type="commerce-add-to-cart-([^"]+)"/g,
      'data-node-type="demo-add-to-cart-$1"',
    )
    .replace(
      /\bdata-node-type="commerce-cart-([^"]+)"/g,
      'data-node-type="demo-cart-$1"',
    )
    .replace(/\bdata-node-type="cart-checkout-button"/g, 'data-node-type="demo-checkout-button"')
    .replace(/\sdata-wf-cart-query="[^"]*"/g, "")
    .replace(/\sdata-wf-cart-type="[^"]*"/g, "")
    .replace(/\sdata-open-product(?:="[^"]*")?/g, "")
    .replace(
      /(<form\b(?=[^>]*data-node-type="demo-add-to-cart-form")[\s\S]*?<\/form>)/gi,
      (form) => form.replace(/\srequired(?:="[^"]*")?/gi, ""),
    )
    .replace(
      /(<input\b(?=[^>]*data-node-type="demo-add-to-cart-button")[^>]*\btype=")submit(")/gi,
      "$1button$2",
    );

  if (!/<\/body\s*>/i.test(renderedHtml)) {
    throw new Error("Page is missing its closing body tag.");
  }

  const pageWithCart = renderedHtml.replace(
    /<\/body\s*>/i,
    '        <script src="/assets/js/cart.js"></script>\n    </body>',
  );

  return rewriteLocalUrls(pageWithCart, basePath);
}

function routeForFile(file, baseDirectory = root) {
  const relativePath = path.relative(baseDirectory, file).split(path.sep).join("/");
  if (relativePath.toLowerCase() === "index.html") {
    return "/";
  }
  return normalizeRoute(`/${relativePath.replace(/\.html$/i, "")}`);
}

module.exports = { renderPage, routeForFile };
