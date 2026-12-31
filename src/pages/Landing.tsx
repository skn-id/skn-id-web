import { Theme } from "../onboarding/Auth";
import { useSkin } from "../state";
import { PublicPage } from "../site/PublicPage";

export function Landing() {
  const { user, authenticate } = useSkin();
  return (
    <PublicPage
      signedIn={!!user}
      accountOrigin={authenticate ? undefined : import.meta.env.VITE_ACCOUNT_ORIGIN}
      theme={<Theme />}
    />
  );
}
