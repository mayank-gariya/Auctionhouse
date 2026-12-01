import { Link } from "react-router-dom";
import Swiggle from "./Swiggle.jsx";
import logo from "../assets/logo.png";
import vr from "../assets/vr.jpg";
import glasses from "../assets/glasses.jpg";

export default function AuthLayout({ title, subtitle, accent, variant, footer, children }) {
  return (
    <main className={`auth ${variant}`}>
      <aside className="auth-show">
        <Swiggle className="top" align="xMaxYMin meet" base="M38 -26C54 48 74 97 112 94C136 92 158 95 188 108" />
        <Swiggle className="bottom" align="xMinYMax meet" base="M-14 -18C4 66 30 112 66 108C112 104 146 122 164 164" />
        <h2>{subtitle} <em>{accent}</em></h2>
        <div className="auth-lots" aria-hidden="true">
          <img src={vr} alt="" />
          <img src={glasses} alt="" />
        </div>
      </aside>

      <section className="auth-side">
        <Link to="/" className="auth-home"><img src={logo} alt="Home" /></Link>
        <div className="auth-box">
          <h1>{title}</h1>
          {children}
          <div className="auth-footer">{footer}</div>
        </div>
      </section>
    </main>
  );
}
