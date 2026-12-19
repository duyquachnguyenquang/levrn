import { redirect } from "next/navigation";

export default function GroupsRedirectPage() {
  redirect("/plans?tab=groups");
}
