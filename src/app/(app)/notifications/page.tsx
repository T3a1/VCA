import { redirect } from "next/navigation";

/** /notifications n'a pas de page propre : le centre est son entrée. */
export default function Notifications() {
  redirect("/notifications/centre");
}
