import { Navbar } from "./Navbar";
import { Footer } from "./Footer";

type CustomerLayoutProps = {
  children: React.ReactNode;
};

export function CustomerLayout({ children }: CustomerLayoutProps) {
  return (
    <div className="min-h-[100dvh] flex flex-col w-full">
      <Navbar />
      <main className="flex-1 flex flex-col w-full">
        {children}
      </main>
      <Footer />
    </div>
  );
}
