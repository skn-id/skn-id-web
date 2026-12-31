import { PreviewNotice } from "../config";
import { Theme } from "../onboarding/Auth";
import { useSkin } from "../state";
import { PublicPage } from "../site/PublicPage";

export function Landing() {
  const { user } = useSkin();
  return (
    <PublicPage
      signedIn={!!user}
      accountOrigin={import.meta.env.VITE_ACCOUNT_ORIGIN}
      notice={<PreviewNotice />}
      theme={<Theme />}
    />
  );
}
