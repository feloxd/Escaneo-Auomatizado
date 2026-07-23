import { redirect } from "next/navigation";
import { getPageUser } from "@/src/middlewares/auth";

export default async function Home() {
  redirect((await getPageUser()) ? "/dashboard" : "/login");
}
