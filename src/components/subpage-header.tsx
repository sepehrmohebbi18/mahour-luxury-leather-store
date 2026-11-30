import Link from "next/link";

export default function SubpageHeader() {
  return <header className="subpage-header"><div className="subpage-header-inner"><Link href="/" className="subpage-back"><span aria-hidden="true">→</span> بازگشت به فروشگاه</Link><Link href="/" className="subpage-brand"><strong>ماهور</strong><small>MAHOUR · LEATHER GOODS</small></Link><nav><Link href="/club">باشگاه مشتریان</Link><Link href="/admin">مدیریت</Link></nav></div></header>;
}
