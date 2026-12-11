import { useEffect, useRef, useState } from "react";
import API from "../services/api";

function renderInlineMarkdown(text, keyPrefix) {
  const tokenPattern = /(\*\*[^*]+\*\*|(?<!\w)\*[^*]+\*(?!\w)|`[^`]+`|\[[^\]]+\]\(https?:\/\/[^)\s]+\))/g;
  return text.split(tokenPattern).map((part, index) => {
    const key = `${keyPrefix}-${index}`;
    if (part.startsWith("**") && part.endsWith("**")) {
      return <strong key={key} className="font-semibold text-white">{part.slice(2, -2)}</strong>;
    }
    if (part.startsWith("*") && part.endsWith("*")) {
      return <em key={key}>{part.slice(1, -1)}</em>;
    }
    if (part.startsWith("`") && part.endsWith("`")) {
      return <code key={key} className="rounded bg-black/30 px-1.5 py-0.5 text-cyan-200">{part.slice(1, -1)}</code>;
    }
    const link = part.match(/^\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)$/);
    if (link) {
      return <a key={key} href={link[2]} target="_blank" rel="noreferrer" className="text-cyan-200 underline underline-offset-2">{link[1]}</a>;
    }
    return part;
  });
}

function MessageContent({ text }) {
  const lines = String(text || "").split(/\r?\n/);
  const blocks = [];
  let index = 0;

  while (index < lines.length) {
    const line = lines[index].trim();
    if (!line) {
      index += 1;
      continue;
    }

    const heading = line.match(/^(#{1,6})\s+(.+?)\s*#*$/);
    if (heading) {
      blocks.push(<h3 key={`heading-${index}`} className="text-base font-semibold text-white">{renderInlineMarkdown(heading[2], `heading-${index}`)}</h3>);
      index += 1;
      continue;
    }

    if (/^(---+|\*\*\*+|___+)$/.test(line)) {
      blocks.push(<hr key={`rule-${index}`} className="border-white/15" />);
      index += 1;
      continue;
    }

    const unordered = /^\s*[-*+]\s+/.test(lines[index]);
    const ordered = /^\s*\d+[.)]\s+/.test(lines[index]);
    if (unordered || ordered) {
      const items = [];
      const itemPattern = unordered ? /^\s*[-*+]\s+(.+)$/ : /^\s*\d+[.)]\s+(.+)$/;
      while (index < lines.length && itemPattern.test(lines[index])) {
        const item = lines[index].match(itemPattern)[1];
        items.push(<li key={`item-${index}`}>{renderInlineMarkdown(item, `item-${index}`)}</li>);
        index += 1;
      }
      const List = unordered ? "ul" : "ol";
      blocks.push(<List key={`list-${index}`} className={`space-y-1 pl-5 ${unordered ? "list-disc" : "list-decimal"}`}>{items}</List>);
      continue;
    }

    const paragraph = [];
    while (index < lines.length) {
      const current = lines[index].trim();
      if (!current || /^(#{1,6})\s+/.test(current) || /^(---+|\*\*\*+|___+)$/.test(current) || /^\s*[-*+]\s+/.test(lines[index]) || /^\s*\d+[.)]\s+/.test(lines[index])) break;
      paragraph.push(current);
      index += 1;
    }
    if (paragraph.length) {
      const key = `paragraph-${index}`;
      blocks.push(<p key={key} className="m-0">{renderInlineMarkdown(paragraph.join(" "), key)}</p>);
    }
  }

  return <div className="space-y-3">{blocks}</div>;
}

export default function Chatbot() {
  const [message, setMessage] = useState("");
  const [chat, setChat] = useState([
    { sender: "bot", text: "Hi, I'm EnggBot. Ask me about careers, placements, resumes, coding, or interview preparation." },
  ]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const chatEndRef = useRef(null);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [chat, loading]);

  const sendMessage = async () => {
    const userMessage = message.trim();
    if (!userMessage || loading) return;

    const updatedChat = [...chat, { sender: "user", text: userMessage }];
    setChat(updatedChat);
    setMessage("");
    setLoading(true);
    setError("");

    try {
      const response = await API.post("/chatbot/chat", {
        message: userMessage,
      });
      setChat([...updatedChat, { sender: "bot", text: response.data.response }]);
    } catch (err) {
      const detail = err.response?.data?.detail;
      setError(
        detail || (err.response
          ? `EnggBot returned an error (${err.response.status}). Please try again.`
          : "Could not reach the backend at http://127.0.0.1:8000. Start the backend and try again."),
      );
    } finally {
      setLoading(false);
    }
  };

  const handleKeyDown = (event) => {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      sendMessage();
    }
  };

  return (
    <div id="chatbot" className="w-full max-w-5xl mx-auto mt-10 md:mt-20 px-4">
      <div className="glass rounded-2xl md:rounded-3xl p-4 md:p-8">
        <h2 className="text-2xl sm:text-3xl md:text-4xl font-bold hero-title text-center mb-6">EnggBot AI Mentor</h2>
        <div className="h-[400px] md:h-[550px] overflow-y-auto flex flex-col gap-3 md:gap-5 pr-2 mb-6" aria-live="polite">
          {chat.map((item, index) => (
            <div key={`${index}-${item.sender}`} className={`max-w-[90%] md:max-w-[80%] p-3 md:p-4 rounded-2xl whitespace-pre-wrap leading-relaxed text-sm md:text-base ${item.sender === "user" ? "bg-gradient-to-r from-violet-500 to-blue-500 ml-auto" : "glass mr-auto"}`}>
              <MessageContent text={item.text} />
            </div>
          ))}
          {loading && <div className="glass p-3 md:p-4 rounded-2xl w-fit text-sm md:text-base">EnggBot is thinking...</div>}
          <div ref={chatEndRef} />
        </div>

        {error && <p role="alert" className="mb-4 text-rose-300 text-sm">{error}</p>}

        <div className="flex flex-col sm:flex-row gap-3">
          <textarea
            rows={1}
            aria-label="Message EnggBot"
            placeholder="Ask about careers, coding, placements, or interview preparation..."
            value={message}
            onChange={(event) => setMessage(event.target.value)}
            onKeyDown={handleKeyDown}
            className="flex-1 bg-black/30 border border-white/10 rounded-xl md:rounded-2xl p-3 md:p-4 outline-none resize-y text-sm md:text-base focus:ring-2 focus:ring-violet-400"
          />
          <button
            type="button"
            onClick={sendMessage}
            disabled={loading || !message.trim()}
            className="w-full sm:w-auto bg-gradient-to-r from-violet-500 to-blue-500 px-6 py-3 md:px-8 rounded-xl md:rounded-2xl font-semibold transition hover:brightness-110 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {loading ? "Sending..." : "Send"}
          </button>
        </div>
      </div>
    </div>
  );
}


