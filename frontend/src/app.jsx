import { useState, useRef } from "react";

const ROLES = ["Frontend Developer", "Backend Developer", "Full Stack Developer", "Data Scientist", "DevOps Engineer", "Product Manager"];
const LEVELS = ["Intern", "Junior", "Mid-level", "Senior", "Lead"];
const TYPES = ["Technical", "Behavioral", "System Design"];

const s = {
    app: { fontFamily: "system-ui,sans-serif", background: "#080c14", minHeight: "100vh", color: "#e2e8f0", padding: "2rem 1rem" },
    inner: { maxWidth: 820, margin: "0 auto" },
    header: { textAlign: "center", marginBottom: "2.5rem" },
    title: { fontSize: "2.2rem", fontWeight: 800, background: "linear-gradient(135deg,#7c3aed,#06b6d4)", WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent", margin: 0 },
    sub: { color: "#64748b", marginTop: "0.5rem" },
    card: { background: "#0f172a", border: "1px solid #1e293b", borderRadius: 14, padding: "1.5rem", marginBottom: "1.5rem" },
    row: { display: "flex", gap: "1rem", flexWrap: "wrap", marginBottom: "1.2rem" },
    group: { display: "flex", flexDirection: "column", gap: 6, flex: 1, minWidth: 160 },
    lbl: { fontSize: "0.8rem", color: "#94a3b8", fontWeight: 500, textTransform: "uppercase", letterSpacing: "0.05em" },
    sel: { background: "#1e293b", border: "1px solid #334155", color: "#e2e8f0", padding: "0.6rem 0.8rem", borderRadius: 8, fontSize: "0.9rem" },
    btn: (color) => ({ background: color, color: "#fff", border: "none", borderRadius: 9, padding: "0.75rem 1.5rem", fontWeight: 600, fontSize: "0.95rem", cursor: "pointer", transition: "opacity 0.2s" }),
    qbox: { background: "#1e293b", border: "1px solid #334155", borderRadius: 10, padding: "1.2rem 1.5rem", fontSize: "1.05rem", lineHeight: 1.6, color: "#f1f5f9", marginBottom: "1rem" },
    textarea: { width: "100%", minHeight: 130, background: "#0a0f1a", border: "1px solid #334155", borderRadius: 9, color: "#e2e8f0", fontFamily: "system-ui", fontSize: "0.95rem", padding: "1rem", resize: "vertical", boxSizing: "border-box", outline: "none" },
    feedback: { background: "#0a0f1a", border: "1px solid #1e293b", borderRadius: 10, padding: "1.2rem 1.5rem", fontFamily: "monospace", fontSize: "0.88rem", lineHeight: 1.8, color: "#cbd5e1", whiteSpace: "pre-wrap", minHeight: 80 },
    badge: (c) => ({ background: c + "22", color: c, border: `1px solid ${c}44`, borderRadius: 6, padding: "0.2rem 0.7rem", fontSize: "0.78rem", fontWeight: 600 }),
    stats: { display: "flex", gap: "1rem", flexWrap: "wrap", marginBottom: "1.5rem" },
    stat: { background: "#0f172a", border: "1px solid #1e293b", borderRadius: 10, padding: "0.8rem 1.2rem", flex: 1, textAlign: "center" },
    statNum: { fontSize: "1.6rem", fontWeight: 700, color: "#7c3aed" },
    statLbl: { fontSize: "0.78rem", color: "#64748b", marginTop: 2 },
};

export default function App() {
    const [role, setRole] = useState("Frontend Developer");
    const [level, setLevel] = useState("Mid-level");
    const [type, setType] = useState("Technical");
    const [question, setQuestion] = useState("");
    const [answer, setAnswer] = useState("");
    const [feedback, setFeedback] = useState("");
    const [loading, setLoading] = useState(false);
    const [fetchingQ, setFetchingQ] = useState(false);
    const [asked, setAsked] = useState([]);
    const [scores, setScores] = useState([]);
    const [round, setRound] = useState(0);
    const fbRef = useRef("");

    const getQuestion = async () => {
        setFetchingQ(true);
        setQuestion("");
        setAnswer("");
        setFeedback("");
        fbRef.current = "";
        try {
            const res = await fetch("http://localhost:5000/api/question", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ role, level, type, asked }),
            });
            const data = await res.json();
            setQuestion(data.question);
            setAsked((prev) => [...prev, data.question]);
            setRound((r) => r + 1);
        } catch {
            setQuestion("❌ Failed to load question. Is the backend running?");
        } finally {
            setFetchingQ(false);
        }
    };

    const evaluate = async () => {
        if (!answer.trim()) return;
        setLoading(true);
        setFeedback("");
        fbRef.current = "";

        try {
            const res = await fetch("http://localhost:5000/api/evaluate", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ question, answer, role, level }),
            });

            const reader = res.body.getReader();
            const decoder = new TextDecoder();

            while (true) {
                const { done, value } = await reader.read();
                if (done) break;
                const lines = decoder.decode(value).split("\n");
                for (const line of lines) {
                    if (line.startsWith("data: ") && line !== "data: [DONE]") {
                        try {
                            const d = JSON.parse(line.slice(6));
                            fbRef.current += d.text;
                            setFeedback(fbRef.current);
                            // extract score
                            const match = fbRef.current.match(/(\d+)\/10/);
                            if (match) {
                                const sc = parseInt(match[1]);
                                setScores((prev) => {
                                    const updated = [...prev];
                                    updated[round - 1] = sc;
                                    return updated;
                                });
                            }
                        } catch { }
                    }
                }
            }
        } catch {
            setFeedback("❌ Evaluation failed. Check your backend.");
        } finally {
            setLoading(false);
        }
    };

    const avg = scores.length ? (scores.reduce((a, b) => a + b, 0) / scores.length).toFixed(1) : "—";

    return (
        <div style={s.app}>
            <div style={s.inner}>
                <div style={s.header}>
                    <h1 style={s.title}>AI Interview Coach</h1>
                    <p style={s.sub}>Practice real interview questions — get instant AI feedback & scores</p>
                </div>

                {round > 0 && (
                    <div style={s.stats}>
                        <div style={s.stat}><div style={s.statNum}>{round}</div><div style={s.statLbl}>Questions Done</div></div>
                        <div style={s.stat}><div style={s.statNum}>{avg}</div><div style={s.statLbl}>Avg Score / 10</div></div>
                        <div style={s.stat}><div style={s.statNum}>{scores.filter(s => s >= 7).length}</div><div style={s.statLbl}>Strong Answers</div></div>
                    </div>
                )}

                <div style={s.card}>
                    <div style={s.row}>
                        <div style={s.group}>
                            <span style={s.lbl}>Role</span>
                            <select style={s.sel} value={role} onChange={e => setRole(e.target.value)}>
                                {ROLES.map(r => <option key={r}>{r}</option>)}
                            </select>
                        </div>
                        <div style={s.group}>
                            <span style={s.lbl}>Level</span>
                            <select style={s.sel} value={level} onChange={e => setLevel(e.target.value)}>
                                {LEVELS.map(l => <option key={l}>{l}</option>)}
                            </select>
                        </div>
                        <div style={s.group}>
                            <span style={s.lbl}>Question Type</span>
                            <select style={s.sel} value={type} onChange={e => setType(e.target.value)}>
                                {TYPES.map(t => <option key={t}>{t}</option>)}
                            </select>
                        </div>
                    </div>
                    <button style={s.btn("#7c3aed")} onClick={getQuestion} disabled={fetchingQ}>
                        {fetchingQ ? "⏳ Loading question..." : round === 0 ? "🎯 Start Interview" : "➡️ Next Question"}
                    </button>
                </div>

                {question && (
                    <div style={s.card}>
                        <div style={{ display: "flex", gap: "0.5rem", marginBottom: "0.8rem" }}>
                            <span style={s.badge("#7c3aed")}>{type}</span>
                            <span style={s.badge("#06b6d4")}>{level}</span>
                            <span style={s.badge("#10b981")}>{role}</span>
                        </div>
                        <div style={s.qbox}>{question}</div>
                        <label style={{ ...s.lbl, display: "block", marginBottom: 8 }}>Your Answer:</label>
                        <textarea
                            style={s.textarea}
                            placeholder="Type your answer here — speak as you would in a real interview..."
                            value={answer}
                            onChange={e => setAnswer(e.target.value)}
                        />
                        <div style={{ marginTop: "1rem" }}>
                            <button
                                style={loading || !answer.trim() ? { ...s.btn("#334155"), opacity: 0.5, cursor: "not-allowed" } : s.btn("#059669")}
                                onClick={evaluate}
                                disabled={loading || !answer.trim()}
                            >
                                {loading ? "⏳ Evaluating..." : "✅ Get Feedback"}
                            </button>
                        </div>
                    </div>
                )}

                {(feedback || loading) && (
                    <div style={s.card}>
                        <div style={{ ...s.lbl, marginBottom: "0.8rem" }}>AI Feedback</div>
                        <div style={s.feedback}>
                            {feedback || <span style={{ color: "#475569" }}>Analyzing your answer...</span>}
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}