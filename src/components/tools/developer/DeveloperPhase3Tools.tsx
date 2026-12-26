"use client";

import { TextTransformStudio } from "@/components/tools/TextTransformStudio";
import {
  base58Decode,
  base58Encode,
  base64UrlDecode,
  base64UrlEncode,
  binaryToDecimal,
  decimalToBinary,
  envToJson,
  graphqlFormatter,
  hexDecodeText,
  hexEncodeText,
  htmlTableGenerator,
  htmlToJsx,
  htmlToText,
  iniToJson,
  jsonFlatten,
  jsonSchemaGenerator,
  jsonSortKeys,
  jsonToTable,
  jsonToToml,
  jsonTreeViewer,
  jsonUnflatten,
  jsonViewer,
  propertiesToJson,
  sqlMinifier,
  tomlToJson,
  utf8DecodeEscapes,
  utf8EncodeEscapes,
  yamlFormatter,
  yamlValidator,
} from "@/lib/engines/developerPhase3";

const DEV_ACCEPT = ".txt,.json,.toml,.ini,.env,.properties,.yaml,.yml,.html,.xml,.sql,.graphql,.gql,.csv,text/plain";

function JsonStudio({
  pendingKey,
  placeholder,
  outputLabel,
  fileName,
  run,
  actions,
  sample,
  inputLabel = "JSON input",
}: {
  pendingKey: string;
  placeholder: string;
  outputLabel: string;
  fileName: string;
  run: (input: string) => string;
  actions?: { id: string; label: string; run: (input: string) => string; primary?: boolean }[];
  sample: string;
  inputLabel?: string;
}) {
  return (
    <TextTransformStudio
      pendingKey={pendingKey}
      actions={actions ?? [{ id: "run", label: "Format JSON", run, primary: true }]}
      sample={sample}
      placeholder={placeholder}
      inputLabel={inputLabel}
      outputLabel={outputLabel}
      downloadFileName={fileName}
      accept={DEV_ACCEPT}
    />
  );
}

export function JsonViewer() {
  return (
    <JsonStudio
      pendingKey="json-viewer"
      run={jsonViewer}
      sample='{"name":"Asha","roles":["admin","editor"],"active":true}'
      placeholder="Paste JSON to validate and view it indented…"
      outputLabel="Formatted JSON"
      fileName="viewer.json"
    />
  );
}

export function JsonTreeViewer() {
  return (
    <JsonStudio
      pendingKey="json-tree-viewer"
      run={jsonTreeViewer}
      sample='{"user":{"name":"Asha","age":30},"tags":["admin","editor"]}'
      placeholder="Paste JSON to see its nested structure as a tree…"
      outputLabel="JSON tree"
      fileName="json-tree.txt"
      actions={[{ id: "tree", label: "Build tree", run: jsonTreeViewer, primary: true }]}
    />
  );
}

export function JsonSortKeys() {
  return (
    <JsonStudio
      pendingKey="json-sort-keys"
      run={jsonSortKeys}
      sample='{"zeta":1,"alpha":{"delta":2,"beta":3}}'
      placeholder="Paste JSON to sort object keys alphabetically at every level…"
      outputLabel="Sorted JSON"
      fileName="sorted.json"
      actions={[{ id: "sort", label: "Sort keys", run: jsonSortKeys, primary: true }]}
    />
  );
}

export function JsonFlatten() {
  return (
    <JsonStudio
      pendingKey="json-flatten"
      run={jsonFlatten}
      sample='{"user":{"name":"Asha","roles":["admin","editor"]}}'
      placeholder="Paste nested JSON to flatten nested keys with dot notation…"
      outputLabel="Flattened JSON"
      fileName="flattened.json"
      actions={[{ id: "flatten", label: "Flatten JSON", run: jsonFlatten, primary: true }]}
    />
  );
}

export function JsonUnflatten() {
  return (
    <JsonStudio
      pendingKey="json-unflatten"
      run={jsonUnflatten}
      sample='{"user.name":"Asha","user.roles.0":"admin","user.roles.1":"editor"}'
      placeholder="Paste JSON with dot-separated keys to rebuild the nested object…"
      outputLabel="Nested JSON"
      fileName="unflattened.json"
      actions={[{ id: "unflatten", label: "Unflatten JSON", run: jsonUnflatten, primary: true }]}
    />
  );
}

export function JsonToTable() {
  return (
    <JsonStudio
      pendingKey="json-to-table"
      run={jsonToTable}
      sample='[{"name":"Asha","score":92},{"name":"Dev","score":78}]'
      placeholder="Paste a JSON object or array of objects to turn into a Markdown table…"
      outputLabel="Markdown table"
      fileName="table.md"
      actions={[{ id: "table", label: "Build table", run: jsonToTable, primary: true }]}
    />
  );
}

export function JsonSchemaGenerator() {
  return (
    <JsonStudio
      pendingKey="json-schema-generator"
      run={jsonSchemaGenerator}
      sample='{"id":1,"name":"Asha","tags":["a","b"],"active":true}'
      placeholder="Paste a sample JSON document to infer a JSON Schema…"
      outputLabel="JSON Schema"
      fileName="schema.json"
      actions={[{ id: "schema", label: "Generate schema", run: jsonSchemaGenerator, primary: true }]}
    />
  );
}

export function JsonToToml() {
  return (
    <JsonStudio
      pendingKey="json-to-toml"
      run={jsonToToml}
      sample='{"title":"Config","server":{"port":8080,"enabled":true}}'
      placeholder="Paste a JSON object to convert it to TOML…"
      outputLabel="TOML output"
      fileName="config.toml"
      actions={[{ id: "toml", label: "Convert to TOML", run: jsonToToml, primary: true }]}
    />
  );
}

export function TomlToJson() {
  return (
    <JsonStudio
      pendingKey="toml-to-json"
      inputLabel="TOML input"
      run={tomlToJson}
      sample={'title = "Config"\n[server]\nport = 8080\nenabled = true'}
      placeholder="Paste TOML with tables, arrays or inline values to convert to JSON…"
      outputLabel="JSON output"
      fileName="config.json"
      actions={[{ id: "json", label: "Convert to JSON", run: tomlToJson, primary: true }]}
    />
  );
}

export function IniToJson() {
  return (
    <JsonStudio
      pendingKey="ini-to-json"
      inputLabel="INI input"
      run={iniToJson}
      sample={"[database]\nhost = localhost\nport = 5432"}
      placeholder="Paste INI sections and key = value lines to convert to JSON…"
      outputLabel="JSON output"
      fileName="ini.json"
      actions={[{ id: "json", label: "Convert INI to JSON", run: iniToJson, primary: true }]}
    />
  );
}

export function EnvToJson() {
  return (
    <JsonStudio
      pendingKey="env-to-json"
      inputLabel=".env input"
      run={envToJson}
      sample={"API_URL=https://example.com\nDEBUG=true\n# comment"}
      placeholder="Paste .env lines such as KEY=value to convert to a JSON object…"
      outputLabel="JSON output"
      fileName="env.json"
      actions={[{ id: "json", label: "Convert ENV to JSON", run: envToJson, primary: true }]}
    />
  );
}

export function PropertiesToJson() {
  return (
    <JsonStudio
      pendingKey="properties-to-json"
      inputLabel="Properties input"
      run={propertiesToJson}
      sample={"app.name = tooldrop\napp.port = 8080"}
      placeholder="Paste Java .properties lines to convert to JSON…"
      outputLabel="JSON output"
      fileName="properties.json"
      actions={[{ id: "json", label: "Convert to JSON", run: propertiesToJson, primary: true }]}
    />
  );
}

export function YamlValidator() {
  return (
    <TextTransformStudio
      pendingKey="yaml-validator"
      actions={[{ id: "validate", label: "Validate YAML", run: yamlValidator, primary: true }]}
      sample={"name: Asha\nskills:\n  - JavaScript\n  - CSS"}
      placeholder="Paste YAML to check it for syntax errors…"
      inputLabel="YAML input"
      outputLabel="Validation result"
      downloadFileName="yaml-validation.txt"
      accept={DEV_ACCEPT}
    />
  );
}

export function YamlFormatter() {
  return (
    <TextTransformStudio
      pendingKey="yaml-formatter"
      actions={[{ id: "format", label: "Format YAML", run: yamlFormatter, primary: true }]}
      sample={"name:   Asha\nskills: [JavaScript,CSS]"}
      placeholder="Paste YAML to indent it consistently with two spaces…"
      inputLabel="YAML input"
      outputLabel="Formatted YAML"
      downloadFileName="formatted.yaml"
      accept={DEV_ACCEPT}
    />
  );
}

export function HtmlToText() {
  return (
    <TextTransformStudio
      pendingKey="html-to-text"
      actions={[{ id: "convert", label: "Extract text", run: htmlToText, primary: true }]}
      sample={"<h1>Title</h1><p>Hello <b>world</b> &amp; friends</p>"}
      placeholder="Paste HTML to strip tags, scripts and styles into clean text…"
      inputLabel="HTML input"
      outputLabel="Plain text"
      downloadFileName="html-text.txt"
      accept={DEV_ACCEPT}
    />
  );
}

export function HtmlToJsx() {
  return (
    <TextTransformStudio
      pendingKey="html-to-jsx"
      actions={[{ id: "convert", label: "Convert to JSX", run: htmlToJsx, primary: true }]}
      sample={'<div class="card" style="color: red"><label for="name">Name</label><br></div>'}
      placeholder="Paste HTML to rename attributes, convert inline styles and close void tags for JSX…"
      inputLabel="HTML input"
      outputLabel="JSX output"
      downloadFileName="component.jsx"
      accept={DEV_ACCEPT}
    />
  );
}

export function HtmlTableGenerator() {
  return (
    <TextTransformStudio
      pendingKey="html-table-generator"
      actions={[{ id: "generate", label: "Generate HTML table", run: htmlTableGenerator, primary: true }]}
      sample={"name,score\nAsha,92\nDev,78"}
      placeholder="Paste CSV or TSV rows; the first row becomes the table header…"
      inputLabel="CSV or TSV rows"
      outputLabel="HTML table"
      downloadFileName="table.html"
      accept={DEV_ACCEPT}
    />
  );
}

export function Base64urlEncoderDecoder() {
  return (
    <TextTransformStudio
      pendingKey="base64url-encoder-decoder"
      actions={[
        { id: "encode", label: "Encode Base64URL", run: base64UrlEncode, primary: true },
        { id: "decode", label: "Decode Base64URL", run: base64UrlDecode },
      ]}
      sample="Hello tooldrop"
      placeholder="Type text to encode, or paste Base64URL text and click Decode…"
      inputLabel="Text or Base64URL"
      outputLabel="Result"
      downloadFileName="base64url.txt"
      accept={DEV_ACCEPT}
    />
  );
}

export function Base58EncoderDecoder() {
  return (
    <TextTransformStudio
      pendingKey="base58-encoder-decoder"
      actions={[
        { id: "encode", label: "Encode Base58", run: base58Encode, primary: true },
        { id: "decode", label: "Decode Base58", run: base58Decode },
      ]}
      sample="Hello tooldrop"
      placeholder="Type text to encode as Base58, or paste Base58 and click Decode…"
      inputLabel="Text or Base58"
      outputLabel="Result"
      downloadFileName="base58.txt"
      accept={DEV_ACCEPT}
    />
  );
}

export function HexEncoderDecoder() {
  return (
    <TextTransformStudio
      pendingKey="hex-encoder-decoder"
      actions={[
        { id: "encode", label: "Encode to HEX", run: hexEncodeText, primary: true },
        { id: "decode", label: "Decode HEX", run: hexDecodeText },
      ]}
      sample="Hello tooldrop"
      placeholder="Type text to encode as UTF-8 hex, or paste hex and click Decode…"
      inputLabel="Text or HEX"
      outputLabel="Result"
      downloadFileName="hex.txt"
      accept={DEV_ACCEPT}
    />
  );
}

export function Utf8EncoderDecoder() {
  return (
    <TextTransformStudio
      pendingKey="utf8-encoder-decoder"
      actions={[
        { id: "encode", label: "Encode UTF-8 escapes", run: utf8EncodeEscapes, primary: true },
        { id: "decode", label: "Decode UTF-8 escapes", run: utf8DecodeEscapes },
      ]}
      sample="café ✓"
      placeholder="Type text to encode as \\xHH UTF-8 escapes, or paste escapes and decode…"
      inputLabel="Text or UTF-8 escapes"
      outputLabel="Result"
      downloadFileName="utf8.txt"
      accept={DEV_ACCEPT}
    />
  );
}

export function SqlMinifier() {
  return (
    <TextTransformStudio
      pendingKey="sql-minifier"
      actions={[{ id: "minify", label: "Minify SQL", run: sqlMinifier, primary: true }]}
      sample={"select id, name\nfrom users\nwhere id = 1"}
      placeholder="Paste SQL to strip comments and extra whitespace…"
      inputLabel="SQL input"
      outputLabel="Minified SQL"
      downloadFileName="minified.sql"
      accept={DEV_ACCEPT}
    />
  );
}

export function GraphqlFormatter() {
  return (
    <TextTransformStudio
      pendingKey="graphql-formatter"
      actions={[{ id: "format", label: "Format GraphQL", run: graphqlFormatter, primary: true }]}
      sample={"query { user(id: 1) { name email } }"}
      placeholder="Paste a GraphQL query or schema to indent selections and braces…"
      inputLabel="GraphQL input"
      outputLabel="Formatted GraphQL"
      downloadFileName="formatted.graphql"
      accept={DEV_ACCEPT}
    />
  );
}

export function BinaryToDecimal() {
  return (
    <TextTransformStudio
      pendingKey="binary-to-decimal"
      actions={[{ id: "convert", label: "Convert to decimal", run: binaryToDecimal, primary: true }]}
      sample="1010 11111111"
      placeholder="Enter one or more binary numbers separated by spaces or new lines…"
      inputLabel="Binary numbers"
      outputLabel="Decimal numbers"
      downloadFileName="decimal.txt"
      accept={DEV_ACCEPT}
    />
  );
}

export function DecimalToBinary() {
  return (
    <TextTransformStudio
      pendingKey="decimal-to-binary"
      actions={[{ id: "convert", label: "Convert to binary", run: decimalToBinary, primary: true }]}
      sample="10 255 1024"
      placeholder="Enter decimal integers separated by spaces or new lines…"
      inputLabel="Decimal integers"
      outputLabel="Binary numbers"
      downloadFileName="binary.txt"
      accept={DEV_ACCEPT}
    />
  );
}
