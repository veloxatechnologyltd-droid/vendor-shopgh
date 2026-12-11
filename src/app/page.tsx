import Storefront from "@/components/Storefront";
import { Footer, HowItWorks } from "@/components/Sections";
import { getActiveProducts } from "@/lib/products";

// Re-read products at most once a minute; admin edits revalidate immediately.
export const revalidate = 60;

export default async function Home() {
  let products: Awaited<ReturnType<typeof getActiveProducts>> = [];
  try {
    products = await getActiveProducts();
  } catch (err) {
    console.error("[home] failed to load products", err);
  }
  return (
    <Storefront
      products={products.map(({ id, name, description, price, imageUrl }) => ({ id, name, description, price, imageUrl }))}
      footer={<Footer />}
    >
      <HowItWorks />
    </Storefront>
  );
}
