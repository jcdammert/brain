import { SignIn } from "@clerk/nextjs";

export default function Page() {
  return (
    <main className="grid min-h-screen place-items-center bg-[radial-gradient(ellipse_at_center,#faf7f2_0%,#ede5d3_100%)]">
      <SignIn />
    </main>
  );
}
