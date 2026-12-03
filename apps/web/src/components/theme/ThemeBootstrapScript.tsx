import { buildThemeBootstrapScript } from "@/lib/theme";

export function ThemeBootstrapScript() {
  return <script dangerouslySetInnerHTML={{ __html: buildThemeBootstrapScript() }} />;
}
