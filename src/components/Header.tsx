import Link from "next/link";
export default function Header() {
  return (
    <>
      <div className="stripe" />
      <div className="nav">
        <Link href="/" className="logo" aria-label="Sadis home"><b>፮</b><i /><span>SADIS</span></Link>
        <nav className="links"><Link href="/rooms">Rooms</Link><a href="#">Dining</a><a href="#">Offers</a><a href="#">Contact</a></nav>
      </div>
    </>
  );
}
