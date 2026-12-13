import {copyFile, readFile, writeFile} from "node:fs/promises";

for (const name of ["monofy-resource-pages.css", "monofy-resource-pages.js"]) {
  await copyFile(name, "dist/" + name);
}
const path = "dist/index.html";
const html = await readFile(path, "utf8");
if (!html.includes("</head>")) throw new Error("Monofy resources: head not found");
await writeFile(path, html.replace("</head>",
  '  <link rel="stylesheet" href="monofy-resource-pages.css?v=1">\n' +
  '  <script defer src="monofy-resource-pages.js?v=1"></script>\n</head>'));
