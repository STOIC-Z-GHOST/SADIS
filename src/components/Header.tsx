import Link from "next/link";
export default function Header() {
  return (
    <>
      <div className="stripe" />
      <div className="nav">
        <Link href="/" className="logo" aria-label="Sadis home"><b>፮</b><i /><span>SADIS</span></Link>
        <nav className="links"><Link href="/rooms">Rooms</Link><Link href="/#dining">Dining</Link><Link href="/#offers">Offers</Link><Link href="/#contact">Contact</Link><Link href="/gallery">Gallery</Link><Link href="/my-stay">My stay</Link><Link href="/book" className="btn cta">Book now</Link></nav>
      </div>
    </>
  );
}
