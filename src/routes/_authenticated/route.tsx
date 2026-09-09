import { createFileRoute, Outlet, redirect } from "@tanstack/react-router";
import { readLocalUser } from "@/lib/localUser";

export const Route = createFileRoute("/_authenticated")({
  ssr: false,
  beforeLoad: () => {
    const user = readLocalUser();
    if (!user) throw redirect({ to: "/auth" });
    return { user };
  },
  component: () => <Outlet />,
});
