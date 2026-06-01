import { createFileRoute } from '@tanstack/react-router';

export const Route = createFileRoute('/')({
  component: IndexPage,
});

function IndexPage() {
  return (
    <div className="bg-white p-8">
      <h1>CKM — BJJ Academy</h1>
    </div>
  );
}
