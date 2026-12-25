const appName = process.env.NEXT_PUBLIC_APP_NAME || "Site Builder";

export default function Home() {
  return (
    <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col justify-center gap-4 p-8">
      <h1 className="text-3xl font-semibold">{appName}</h1>
      <p className="text-lg">
        Milestone 1 placeholder. Sign-up, the dashboard and the editor arrive in later milestones.
      </p>
    </main>
  );
}
