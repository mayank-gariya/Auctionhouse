import { Link } from "react-router-dom";
import logo from "../assets/logo.png";
import Swiggle from "../components/Swiggle.jsx";

const MESSAGES = {
  400: "Bad Request",
  401: "Unauthorized",
  403: "Forbidden",
  404: "Page not found",
  409: "Conflict",
  422: "Validation Error",
  429: "Too Many Requests",
  500: "Internal Server Error",
  503: "Service Unavailable",
};

export default function ErrorPage({ status, message }) {
  // A missing status means the request never reached the server
  const title = status ? MESSAGES[status] || "Something went wrong" : "Connection problem";
  // Server error details are never shown to users
  const detail = status && status < 500 ? message : "";
  const fallback = status === 404 ? "Oops, go back. Wrong destination." : "Oops, something went wrong.";

  return (
    <main className="error">
      <Swiggle className="top" align="xMaxYMin meet" base="M38 -26C54 48 74 97 112 94C136 92 158 95 188 108" />
      <Swiggle className="bottom" align="xMinYMax meet" base="M-14 -18C4 66 30 112 66 108C112 104 146 122 164 164" />
      <img src={logo} alt="" />
      <h1>{status && <span>{status} </span>}<em>{title}</em></h1>
      <div className="error-help">
        <p>{detail || fallback}</p>
        <Link to="/">Click here</Link>
      </div>
    </main>
  );
}
