import { redirect } from 'next/navigation';

export const metadata = { title: 'الدعاء' };

export default function DuaCloudPage() {
  redirect('/dua-box#dua-feed');
}
