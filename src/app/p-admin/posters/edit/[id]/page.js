import EditPosterPage from "@/app/components/template/p-admin/posters/EditPosterPage";

export default async function Page({ params }) {
  const { id } = await params;

  return <EditPosterPage posterId={id} />;
}
