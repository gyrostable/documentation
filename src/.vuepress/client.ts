import { defineComponent, h } from "vue";
import { defineClientConfig, withBase } from "vuepress/client";

function sanitizePdfPath(rawUrl: string): string | null {
  const trimmed = rawUrl.trim();
  if (!trimmed || /[\u0000-\u001F\u007F]/.test(trimmed) || trimmed.includes("\\")) {
    return null;
  }
  if (
    !trimmed.startsWith("/assets/") ||
    trimmed.startsWith("//") ||
    trimmed.includes("?") ||
    trimmed.includes("#")
  ) {
    return null;
  }
  const segments = trimmed.slice(1).split("/");
  if (
    segments.length !== 2 ||
    segments[0] !== "assets" ||
    !segments[1] ||
    segments[1] === "." ||
    segments[1] === ".." ||
    /(%2f|%5c|%00)/i.test(segments[1]) ||
    !segments[1].toLowerCase().endsWith(".pdf")
  ) {
    return null;
  }
  let decodedName: string;
  try {
    decodedName = decodeURIComponent(segments[1]);
  } catch {
    return null;
  }
  if (
    !decodedName ||
    decodedName === "." ||
    decodedName === ".." ||
    decodedName.includes("/") ||
    decodedName.includes("\\") ||
    decodedName.includes("%") ||
    /[\u0000-\u001F\u007F]/.test(decodedName) ||
    !decodedName.toLowerCase().endsWith(".pdf")
  ) {
    return null;
  }
  try {
    const parsed = new URL(trimmed, "https://example.invalid");
    if (
      parsed.origin !== "https://example.invalid" ||
      parsed.pathname !== trimmed ||
      !parsed.pathname.toLowerCase().endsWith(".pdf")
    ) {
      return null;
    }
    return withBase(trimmed);
  } catch {
    return null;
  }
}

const SafePdfEmbed = defineComponent({
  name: "PDF",
  props: {
    url: { type: String, required: true },
    title: { type: String, default: undefined },
    height: { type: [String, Number], default: "600px" },
    width: { type: [String, Number], default: "100%" },
  },
  setup(props) {
    return () => {
      const safeUrl = sanitizePdfPath(props.url);
      if (!safeUrl) {
        return null;
      }

      const fileNameMatch = /\/([^/?#]+)\.pdf/i.exec(props.url);
      let decodedFileName = "PDF Viewer";
      if (fileNameMatch) {
        try {
          decodedFileName = decodeURIComponent(fileNameMatch[1]);
        } catch {
          decodedFileName = fileNameMatch[1];
        }
      }
      const decodedTitle = props.title || decodedFileName;

      const cssWidth =
        typeof props.width === "number" ? `${props.width}px` : props.width;
      const cssHeight =
        typeof props.height === "number" ? `${props.height}px` : props.height;

      return h("div", { class: "pdf-viewer-block" }, [
        h(
          "div",
          {
            class: "pdf-viewer-wrapper",
            style: { width: cssWidth, height: cssHeight },
          },
          [
            h("iframe", {
              class: "pdf-viewer",
              src: safeUrl,
              title: decodedTitle,
              loading: "lazy",
              allow: "fullscreen",
            }),
          ]
        ),
        h("p", { class: "pdf-viewer-fallback" }, [
          h(
            "a",
            {
              href: safeUrl,
              target: "_blank",
              rel: "noopener noreferrer",
            },
            `Open / Download ${decodedTitle} (PDF)`
          ),
        ]),
      ]);
    };
  },
});

export default defineClientConfig({
  enhance({ app }) {
    app.component("PDF", SafePdfEmbed);
  },
});
