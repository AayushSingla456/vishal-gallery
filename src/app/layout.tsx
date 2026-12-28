import "@fontsource-variable/inter";
import "@fontsource-variable/cormorant-garamond";
import "./globals.css";

export const metadata = {
  icons: { icon: "data:," },
  title: "Vishal Gallery | Furniture showroom in Faridabad",
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-IN">
      <body>{children}</body>
    </html>
  );
}
