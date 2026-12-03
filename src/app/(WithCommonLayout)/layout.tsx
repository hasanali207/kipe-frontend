import AnnouncementBar from "@/components/shared/AnnouncementBar";
import Footer from "@/components/shared/footer";
import NavBar from "@/components/shared/navbar";
import WhatsAppButton from "@/components/shared/WhatsAppButton";
import { WebsiteProvider } from "@/components/website/WebsiteProvider";
import { getWebsite } from "@/lib/website";

// Every public page: website content from the dashboard + menu + footer
const CommonLayout = async ({ children }: { children: React.ReactNode }) => {
  const website = await getWebsite();

  return (
    <WebsiteProvider data={website}>
      <AnnouncementBar />
      <NavBar />
      <main className="min-h-screen bg-white text-slate-800">{children}</main>
      <Footer />
      <WhatsAppButton />
    </WebsiteProvider>
  );
};

export default CommonLayout;
