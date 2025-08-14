const fs = require("fs");
const path = require("path");

const inputFiles = [
  "easylist.txt",
  "easyprivacy.txt",
  "fanboy-annoyance.txt",
  "fanboy-cookiemonster.txt"
];

let rules = [];
let idCounter = 1;

function isAscii(str) {
  return /^[\x00-\x7F]*$/.test(str);
}

function processLine(line) {
  // Remove BOM and trim spaces
  line = line.replace(/^\uFEFF/, "").trim();

  // Skip comments or empty lines
  if (!line || line.startsWith("!") || line.startsWith("[")) return null;

  // Skip element hiding rules (## or #@#)
  if (line.includes("##") || line.includes("#@#")) return null;

  // For Chrome DNR, only allow ASCII in urlFilter
  if (!isAscii(line)) return null;

  // Remove unsupported regex delimiters like /^...$/ — only keep the pattern
  if (line.startsWith("/") && line.endsWith("/")) {
    line = line.slice(1, -1);
  }

  return {
    id: idCounter++,
    priority: 1,
    action: { type: "block" },
    condition: { urlFilter: line, resourceTypes: ["main_frame", "sub_frame", "script", "xmlhttprequest"] }
  };
}

// Read and process each file
inputFiles.forEach(file => {
  const content = fs.readFileSync(path.join(__dirname, file), "utf-8");
  content.split(/\r?\n/).forEach(line => {
    const rule = processLine(line);
    if (rule) rules.push(rule);
  });
});

// Remove duplicates by urlFilter
rules = rules.filter((rule, index, self) =>
  index === self.findIndex(r => r.condition.urlFilter === rule.condition.urlFilter)
);

fs.writeFileSync("easylist.json", JSON.stringify(rules, null, 2));
console.log(`✅ Created easylist.json with ${rules.length} rules`);
