// Same word reveal as ScrollText, timed to play as the opening panels slide away
export default function IntroText({ text, start = 0 }) {
  return text.split(" ").map((word, i) => (
    <span key={i} className="word intro-word" style={{ animationDelay: `${2.5 + (start + i) * 0.16}s` }}>
      {word}{" "}
    </span>
  ));
}
