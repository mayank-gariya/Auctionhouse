import Navbar from "../components/Navbar.jsx";
import Opening from "../components/Opening.jsx";
import StepsPath from "../components/StepsPath.jsx";
import DummyAuctions from "../components/DummyAuctions.jsx";
import WaveText from "../components/WaveText.jsx";
import { useReveal } from "../hooks/useReveal.js";
import { useCursorDeflect } from "../hooks/useCursorDeflect.js";
import GavelCard from "../components/GavelCard.jsx";
import vr from "../assets/vr.jpg";
import glasses from "../assets/glasses.jpg";
import IntroText from "../components/IntroText.jsx";
import ScrollText from "../components/ScrollText.jsx";
import Tape from "../components/Tape.jsx";

function ItemCard({ image, name, className }) {
  return (
    <figure className={`item-card ${className}`} data-deflect data-reveal>
      <img src={image} alt={name} />
    </figure>
  );
}

export default function Landing() {
  const deflect = useCursorDeflect();
  const reveal = useReveal();

  return (
    <div className="landing" ref={(node) => { deflect.current = node; reveal.current = node; }}>
      <Opening />
      <Navbar />
      <section className="hero">
        <h1 data-deflect="1.5"><IntroText text="Auction" /><em><IntroText text="Where you Sell" start={1} /></em></h1>
        <p data-deflect="1"><IntroText text="Add Friends and Have fun !" start={5} /></p>
      </section>

      <WaveText />

      <section id="auctions" className="showcase">
        <div data-reveal>
          <GavelCard />
        </div>
        <ItemCard className="first" image={vr} name="VR head set, at $900" />
        <ItemCard className="second" image={glasses} name="Meta Glasses, at $500" />
      </section>

      <StepsPath />
      <DummyAuctions />

      <footer>
        <ScrollText as="h2" text="THANK YOU" />
        <ScrollText className="sub" text="FOR BIDDING" />
        <Tape />
      </footer>
    </div>
  );
}
