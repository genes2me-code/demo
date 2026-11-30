const fs = require("node:fs");
const path = require("node:path");
const { renderPage, routeForFile } = require("./site-template");

const root = __dirname;
const outputDirectory = path.join(root, "dist");
const ignoredRootEntries = new Set([
  "build.js",
  ".github",
  ".gitignore",
  "dist",
  "node_modules",
  "package.json",
  "partials",
  "README.md",
  "server.js",
  "site-template.js",
]);

function copyDirectory(sourceDirectory, destinationDirectory, relativeDirectory = "") {
  fs.mkdirSync(destinationDirectory, { recursive: true });

  for (const entry of fs.readdirSync(sourceDirectory, { withFileTypes: true })) {
    if (!relativeDirectory && ignoredRootEntries.has(entry.name)) {
      continue;
    }

    const sourcePath = path.join(sourceDirectory, entry.name);
    const destinationPath = path.join(destinationDirectory, entry.name);
    const relativePath = path.join(relativeDirectory, entry.name);

    if (entry.isDirectory()) {
      copyDirectory(sourcePath, destinationPath, relativePath);
      continue;
    }

    if (!entry.isFile()) {
      continue;
    }

    if (path.extname(entry.name).toLowerCase() === ".html") {
      const sourceHtml = fs.readFileSync(sourcePath, "utf8");
      const renderedHtml = renderPage(sourceHtml, routeForFile(sourcePath), process.env.BASE_PATH || "");
      fs.writeFileSync(destinationPath, renderedHtml, "utf8");
    } else {
      fs.copyFileSync(sourcePath, destinationPath);
    }
  }
}

fs.rmSync(outputDirectory, { recursive: true, force: true });
copyDirectory(root, outputDirectory);
console.log(`Built static site in ${outputDirectory}`);
