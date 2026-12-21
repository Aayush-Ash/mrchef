import { notFound } from 'next/navigation';

/** Any unknown path inside the app shows the not-found page with the sidebar. */
export default function Page() {
  notFound();
}
