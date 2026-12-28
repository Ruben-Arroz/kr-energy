import { Logo } from "@/components/ui/logo";

export default function Home() {
  return (
    <main className="grid min-h-dvh place-items-center p-8">
      <h1>
        <Logo variante="vertical" className="h-[70dvh] max-h-[40rem] w-auto" />
      </h1>
    </main>
  );
}
