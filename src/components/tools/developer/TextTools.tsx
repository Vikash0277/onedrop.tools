"use client";

import { TextTransformStudio } from "@/components/tools/TextTransformStudio";
import {
  csvToJson,
  decodeBase64,
  decodeJwtReport,
  decodeUrlText,
  encodeBase64,
  encodeUrlText,
  jsonToCsv,
  jsonToTypeScript,
  jsonToYaml,
  markdownTableFromData,
  minifyJsonText,
  validateJsonText,
  yamlToJson,
} from "@/lib/engines/developer/converters";
import {
  formatCss,
  formatHtml,
  formatJavaScript,
  formatSql,
  formatXml,
  minifyCss,
  minifyJavaScript,
} from "@/lib/engines/developer/formatters";

const JSON_SAMPLE = `{
  "app": "tooldrop",
  "private": true,
  "tools": ["json-validator", "base64-encoder-decoder"]
}`;

export function JsonValidator() {
  return (
    <TextTransformStudio
      actions={[
        {
          id: "validate",
          label: "Validate JSON",
          run: validateJsonText,
          primary: true,
        },
      ]}
      sample={JSON_SAMPLE}
      placeholder="Paste JSON to check its syntax…"
      inputLabel="JSON input"
      outputLabel="Validation report"
      downloadFileName="json-validation.txt"
      accept=".json,.txt,application/json,text/plain"
    />
  );
}

export function JsonMinifier() {
  return (
    <TextTransformStudio
      actions={[
        {
          id: "minify",
          label: "Minify JSON",
          run: minifyJsonText,
          primary: true,
        },
      ]}
      sample={JSON_SAMPLE}
      placeholder="Paste formatted JSON to minify…"
      inputLabel="JSON input"
      outputLabel="Minified JSON"
      downloadFileName="minified.json"
      downloadMime="application/json"
      accept=".json,.txt,application/json,text/plain"
    />
  );
}

export function JsonToCsv() {
  return (
    <TextTransformStudio
      actions={[
        {
          id: "convert",
          label: "Convert to CSV",
          run: jsonToCsv,
          primary: true,
        },
      ]}
      sample={`[
  { "name": "Ada", "role": "Engineer" },
  { "name": "Linus", "role": "Maintainer" }
]`}
      placeholder='Paste a JSON array of objects, e.g. [{"name":"Ada"}]'
      inputLabel="JSON array"
      outputLabel="CSV output"
      downloadFileName="data.csv"
      downloadMime="text/csv"
      accept=".json,application/json"
    />
  );
}

export function CsvToJson() {
  return (
    <TextTransformStudio
      actions={[
        {
          id: "convert",
          label: "Convert to JSON",
          run: (input) => csvToJson(input, 2),
          primary: true,
        },
      ]}
      sample={`name,role\nAda,Engineer\nLinus,Maintainer`}
      placeholder={"Paste CSV with a header row, e.g.\nname,role\nAda,Engineer"}
      inputLabel="CSV input"
      outputLabel="JSON output"
      downloadFileName="data.json"
      downloadMime="application/json"
      accept=".csv,.tsv,.txt,text/csv,text/plain"
    />
  );
}

export function JsonToYaml() {
  return (
    <TextTransformStudio
      actions={[
        {
          id: "convert",
          label: "Convert to YAML",
          run: jsonToYaml,
          primary: true,
        },
      ]}
      sample={`{
  "service": "tooldrop",
  "features": ["offline", "private"],
  "limits": { "files": 5 }
}`}
      placeholder="Paste JSON to convert into YAML…"
      inputLabel="JSON input"
      outputLabel="YAML output"
      downloadFileName="data.yaml"
      downloadMime="text/yaml"
      accept=".json,.yaml,.yml,application/json,text/yaml"
    />
  );
}

export function YamlToJson() {
  return (
    <TextTransformStudio
      actions={[
        {
          id: "convert",
          label: "Convert to JSON",
          run: yamlToJson,
          primary: true,
        },
      ]}
      sample={`service: tooldrop
features:
  - offline
  - private
limits:
  files: 5`}
      placeholder="Paste YAML to convert into JSON…"
      inputLabel="YAML input"
      outputLabel="JSON output"
      downloadFileName="data.json"
      downloadMime="application/json"
      accept=".yaml,.yml,.json,text/yaml,application/json"
    />
  );
}

export function JsonToTypeScript() {
  return (
    <TextTransformStudio
      actions={[
        {
          id: "convert",
          label: "Generate TypeScript",
          run: (input) => jsonToTypeScript(input, "Root"),
          primary: true,
        },
      ]}
      sample={`{
  "user": { "id": 1, "name": "Ada" },
  "tags": ["admin", "editor"]
}`}
      placeholder="Paste a JSON object to turn into TypeScript interfaces…"
      inputLabel="JSON sample"
      outputLabel="TypeScript types"
      downloadFileName="types.ts"
      downloadMime="text/typescript"
      accept=".json,application/json"
    />
  );
}

export function XmlFormatter() {
  return (
    <TextTransformStudio
      actions={[
        {
          id: "format",
          label: "Format XML",
          run: formatXml,
          primary: true,
        },
      ]}
      sample={`<invoice id="42"><customer>Ada</customer><total currency="INR">1250</total></invoice>`}
      placeholder="Paste XML to indent and inspect…"
      inputLabel="XML input"
      outputLabel="Formatted XML"
      downloadFileName="document.xml"
      downloadMime="application/xml"
      accept=".xml,.svg,.txt,application/xml,text/xml,image/svg+xml"
    />
  );
}

export function HtmlFormatter() {
  return (
    <TextTransformStudio
      actions={[
        {
          id: "format",
          label: "Format HTML",
          run: formatHtml,
          primary: true,
        },
      ]}
      sample={`<article class="card"><h2>Title</h2><p>Some text</p></article>`}
      placeholder="Paste HTML to indent it cleanly…"
      inputLabel="HTML input"
      outputLabel="Formatted HTML"
      downloadFileName="document.html"
      downloadMime="text/html"
      accept=".html,.htm,.txt,text/html,text/plain"
    />
  );
}

export function CssFormatter() {
  return (
    <TextTransformStudio
      actions={[
        {
          id: "format",
          label: "Format CSS",
          run: formatCss,
          primary: true,
        },
      ]}
      sample={`.card{color:#167e62;padding:12px 16px}.card:hover{opacity:.9}`}
      placeholder="Paste CSS to format it…"
      inputLabel="CSS input"
      outputLabel="Formatted CSS"
      downloadFileName="styles.css"
      downloadMime="text/css"
      accept=".css,.txt,text/css,text/plain"
    />
  );
}

export function CssMinifier() {
  return (
    <TextTransformStudio
      actions={[
        {
          id: "minify",
          label: "Minify CSS",
          run: minifyCss,
          primary: true,
        },
      ]}
      sample={`/* card styles */
.card {
  color: #167e62;
  padding: 12px 16px;
}
.card:hover {
  opacity: 0.9;
}`}
      placeholder="Paste CSS to strip whitespace and comments…"
      inputLabel="CSS input"
      outputLabel="Minified CSS"
      downloadFileName="styles.min.css"
      downloadMime="text/css"
      accept=".css,.txt,text/css,text/plain"
    />
  );
}

export function JavascriptFormatter() {
  return (
    <TextTransformStudio
      actions={[
        {
          id: "format",
          label: "Format JavaScript",
          run: formatJavaScript,
          primary: true,
        },
      ]}
      sample={`const add=(a,b)=>{return a+b};console.log(add(2,3));`}
      placeholder="Paste JavaScript to format it…"
      inputLabel="JavaScript input"
      outputLabel="Formatted JavaScript"
      downloadFileName="script.js"
      downloadMime="application/javascript"
      accept=".js,.mjs,.jsx,.txt,application/javascript,text/plain"
    />
  );
}

export function JavascriptMinifier() {
  return (
    <TextTransformStudio
      actions={[
        {
          id: "minify",
          label: "Minify JavaScript",
          run: minifyJavaScript,
          primary: true,
        },
      ]}
      sample={`function total(items) {
  let sum = 0;
  for (const item of items) {
    sum += item.price;
  }
  return sum;
}`}
      placeholder="Paste JavaScript to minify it with Terser…"
      inputLabel="JavaScript input"
      outputLabel="Minified JavaScript"
      downloadFileName="script.min.js"
      downloadMime="application/javascript"
      accept=".js,.mjs,.jsx,.txt,application/javascript,text/plain"
    />
  );
}

export function SqlFormatter() {
  return (
    <TextTransformStudio
      actions={[
        {
          id: "format",
          label: "Format SQL",
          run: formatSql,
          primary: true,
        },
      ]}
      sample={`select u.id, u.name, count(o.id) as orders from users u left join orders o on o.user_id = u.id group by u.id, u.name order by orders desc`}
      placeholder="Paste a SQL query to format it…"
      inputLabel="SQL input"
      outputLabel="Formatted SQL"
      downloadFileName="query.sql"
      downloadMime="application/sql"
      accept=".sql,.txt,application/sql,text/plain"
    />
  );
}

export function Base64EncoderDecoder() {
  return (
    <TextTransformStudio
      actions={[
        {
          id: "encode",
          label: "Encode Base64",
          run: encodeBase64,
          primary: true,
        },
        {
          id: "decode",
          label: "Decode Base64",
          run: decodeBase64,
        },
      ]}
      sample="Hello, tooldrop ✓"
      placeholder="Paste plain text to encode, or a Base64 string to decode…"
      inputLabel="Text or Base64"
      outputLabel="Result"
      downloadFileName="base64-result.txt"
      accept=".txt,.b64,text/plain"
    />
  );
}

export function UrlEncoderDecoder() {
  return (
    <TextTransformStudio
      actions={[
        {
          id: "encode",
          label: "Encode URL",
          run: encodeUrlText,
          primary: true,
        },
        {
          id: "decode",
          label: "Decode URL",
          run: decodeUrlText,
        },
      ]}
      sample="hello world & more/100%"
      placeholder="Paste text to percent-encode, or encoded text to decode…"
      inputLabel="Text or encoded URL"
      outputLabel="Result"
      downloadFileName="url-result.txt"
      accept=".txt,.url,text/plain"
    />
  );
}

const JWT_SAMPLE =
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxMjM0NTY3ODkwIiwibmFtZSI6IkFkYSBMb3ZlbGFjZSIsImlhdCI6MTcwMDAwMDAwMH0.signature";

export function JwtDecoder() {
  return (
    <TextTransformStudio
      actions={[
        {
          id: "decode",
          label: "Decode JWT",
          run: decodeJwtReport,
          primary: true,
        },
      ]}
      sample={JWT_SAMPLE}
      placeholder="Paste a JWT in header.payload.signature format…"
      inputLabel="JSON Web Token"
      outputLabel="Decoded token"
      downloadFileName="jwt-decoded.json"
      downloadMime="application/json"
      accept=".txt,.jwt,text/plain"
    />
  );
}

export function MarkdownTableGenerator() {
  return (
    <TextTransformStudio
      actions={[
        {
          id: "generate",
          label: "Generate Markdown table",
          run: markdownTableFromData,
          primary: true,
        },
      ]}
      sample={`Name\tLanguage\tScore\nAda\tAnalytical Engine\t10\nLinus\tC\t9`}
      placeholder={"Paste tab-separated or CSV rows. The first row becomes the header."}
      inputLabel="Rows (TSV or CSV)"
      outputLabel="Markdown table"
      downloadFileName="table.md"
      downloadMime="text/markdown"
      accept=".tsv,.csv,.txt,text/tab-separated-values,text/csv,text/plain"
    />
  );
}
