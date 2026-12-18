import { ImageResponse } from "next/og";

export const alt = "tooldrop — Free, private online tools";
export const size = {
  width: 1200,
  height: 630,
};
export const contentType = "image/png";

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          background: "#fffdf6",
          color: "#18221d",
          display: "flex",
          flexDirection: "column",
          height: "100%",
          justifyContent: "space-between",
          padding: "72px",
          width: "100%",
        }}
      >
        <div style={{ display: "flex", flexDirection: "column", gap: "18px" }}>
          <div style={{ display: "flex", fontSize: 88, fontWeight: 700 }}>
            tooldrop
          </div>
          <div style={{ color: "#53645a", display: "flex", fontSize: 34 }}>
            Free online tools. Private by design.
          </div>
        </div>
        <div style={{ display: "flex", flexWrap: "wrap", gap: "14px" }}>
          {["JSON Formatter", "QR Generator", "Image Converter", "PDF Tools"].map(
            (tool) => (
              <div
                key={tool}
                style={{
                  border: "2px solid #d5d9c9",
                  borderRadius: "18px",
                  display: "flex",
                  fontSize: 24,
                  padding: "16px 22px",
                }}
              >
                {tool}
              </div>
            )
          )}
        </div>
        <div style={{ color: "#53645a", display: "flex", fontSize: 22 }}>
          No sign-up · Files stay in your browser
        </div>
      </div>
    ),
    size
  );
}
