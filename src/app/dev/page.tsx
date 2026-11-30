import { DevPanel } from "../../devpanel";

export const metadata = {
  title: "SARA Developer Panel (/dev)",
  description: "Read-only inspection panel with personal data masking",
};

export default function DevPage() {
  return <DevPanel />;
}
