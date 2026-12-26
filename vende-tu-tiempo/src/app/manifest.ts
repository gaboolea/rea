import type { MetadataRoute } from "next";
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Vende Tu Tiempo",
    short_name: "Vende Tu Tiempo",
    description: "Publica lo que necesitas u ofrece tu tiempo.",
    start_url: "/",
    display: "standalone",
    background_color: "#f3f7f6",
    theme_color: "#071a2e",
    lang: "es-CL",
    icons: [{ src: "/icon.svg", sizes: "any", type: "image/svg+xml" }],
  };
}
