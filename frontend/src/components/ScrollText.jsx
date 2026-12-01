import { useScrollReveal } from "../hooks/useScrollReveal.js";

export default function ScrollText({ as: Tag = "p", text, ...rest }) {
  const ref = useScrollReveal();

  return (
    <Tag ref={ref} {...rest}>
      {text.split(" ").map((word, i) => <span key={i} className="word">{word} </span>)}
    </Tag>
  );
}
