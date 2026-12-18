import SepRedirectForm from "./SepRedirectForm";

export default async function SepRedirectPage({ searchParams }) {
  const params = await searchParams;
  const token = typeof params?.token === "string" ? params.token : "";

  return <SepRedirectForm token={token} />;
}
