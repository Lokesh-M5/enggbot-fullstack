import { useEffect, useRef, useState } from "react";
import { Mic, Square, Volume2, VolumeX } from "lucide-react";
import API from "../services/api";

const fieldClass = "w-full bg-black/30 border border-white/10 rounded-xl p-3 text-white placeholder:text-gray-500 focus:outline-none focus:ring-2 focus:ring-violet-400";

export default function MockInterviewer() {
  const [candidateName, setCandidateName] = useState("");
  const [roleTitle, setRoleTitle] = useState("");
  const [skills, setSkills] = useState("");
  const [roleDescription, setRoleDescription] = useState("");
  const [questionCount, setQuestionCount] = useState(5);
  const [session, setSession] = useState(null);
  const [answer, setAnswer] = useState("");
  const [evaluation, setEvaluation] = useState(null);
  const [summary, setSummary] = useState(null);
  const [aiAvailable, setAiAvailable] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [speechError, setSpeechError] = useState("");
  const [speechSupported, setSpeechSupported] = useState(false);
  const [recording, setRecording] = useState(false);
  const [recognitionLanguage, setRecognitionLanguage] = useState("en-IN");
  const [speechOutputSupported, setSpeechOutputSupported] = useState(false);
  const [isReading, setIsReading] = useState(false);
  const recognitionRef = useRef(null);

  useEffect(() => {
    setSpeechSupported(Boolean(window.SpeechRecognition || window.webkitSpeechRecognition));
    setSpeechOutputSupported(Boolean(window.speechSynthesis && window.SpeechSynthesisUtterance));
    return () => {
      recognitionRef.current?.abort();
      window.speechSynthesis?.cancel();
    };
  }, []);

  const readQuestionAloud = () => {
    if (!speechOutputSupported || !session?.question) return;
    const synth = window.speechSynthesis;
    if (isReading) {
      synth.cancel();
      setIsReading(false);
      return;
    }

    const utterance = new window.SpeechSynthesisUtterance(session.question);
    utterance.lang = recognitionLanguage;
    utterance.rate = 0.95;
    utterance.onend = () => setIsReading(false);
    utterance.onerror = () => setIsReading(false);
    synth.cancel();
    synth.speak(utterance);
    setIsReading(true);
  };

  const startRecording = () => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      setSpeechError("Voice input is not supported in this browser. Open EnggBot in Chrome or Edge to record an answer.");
      return;
    }

    setSpeechError("");
    const recognition = new SpeechRecognition();
    const previousAnswer = answer.trim();
    recognition.lang = recognitionLanguage;
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.onstart = () => setRecording(true);
    recognition.onresult = (event) => {
      const transcript = Array.from(event.results)
        .map((result) => result[0]?.transcript || "")
        .join("")
        .trim();
      setAnswer(previousAnswer ? `${previousAnswer} ${transcript}` : transcript);
    };
    recognition.onerror = (event) => {
      setRecording(false);
      if (event.error === "not-allowed" || event.error === "service-not-allowed") {
        setSpeechError("Microphone access was denied. Allow microphone access in your browser, then try again.");
      } else if (event.error !== "aborted" && event.error !== "no-speech") {
        setSpeechError("Speech recognition stopped. Check your microphone and connection, then try again.");
      }
    };
    recognition.onend = () => {
      setRecording(false);
      if (recognitionRef.current === recognition) recognitionRef.current = null;
    };
    recognitionRef.current = recognition;
    try {
      recognition.start();
    } catch {
      recognitionRef.current = null;
      setRecording(false);
      setSpeechError("Could not start voice input. Please try again.");
    }
  };

  const stopRecording = () => {
    recognitionRef.current?.stop();
    setRecording(false);
  };

  const startInterview = async (event) => {
    event.preventDefault();
    setLoading(true);
    setError("");
    setEvaluation(null);
    setSummary(null);
    try {
      const response = await API.post("/interview/mock/start", {
        candidate_name: candidateName.trim(),
        role_title: roleTitle.trim(),
        role_description: roleDescription.trim(),
        skills: skills.split(",").map((skill) => skill.trim()).filter(Boolean),
        question_count: Number(questionCount),
      });
      setSession(response.data);
      setAiAvailable(response.data.ai_available);
    } catch (err) {
      setError(err.response?.data?.detail || "Could not start the interview. Check that the backend is running and try again.");
    } finally {
      setLoading(false);
    }
  };

  const submitAnswer = async (event) => {
    event.preventDefault();
    if (!answer.trim() || !session || recording) return;
    window.speechSynthesis?.cancel();
    setIsReading(false);
    setLoading(true);
    setError("");
    try {
      const response = await API.post(`/interview/mock/${session.session_id}/answer`, { answer: answer.trim() });
      setEvaluation(response.data.evaluation);
      setAiAvailable(response.data.ai_available);
      setAnswer("");
      setSpeechError("");
      if (response.data.completed) {
        setSummary(response.data.summary);
      } else {
        setSession((current) => ({
          ...current,
          question: response.data.next_question,
          question_number: response.data.question_number + 1,
        }));
      }
    } catch (err) {
      setError(err.response?.data?.detail || "Your answer could not be submitted. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const resetInterview = () => {
    recognitionRef.current?.abort();
    window.speechSynthesis?.cancel();
    setIsReading(false);
    recognitionRef.current = null;
    setRecording(false);
    setSession(null);
    setEvaluation(null);
    setSummary(null);
    setAnswer("");
    setError("");
    setSpeechError("");
  };

  return (
    <div id="mock-interviewer" className="max-w-6xl mx-auto px-4">
      <div className="glass rounded-3xl p-6 md:p-10">
        <p className="text-sm uppercase tracking-[0.2em] text-violet-300 mb-3">Practice before the real conversation</p>
        <h2 className="text-3xl md:text-4xl font-bold mb-3">AI Mock Interviewer</h2>
        <p className="text-gray-300 max-w-3xl mb-8">Set the role and required skills. Answer one question at a time, then review feedback on your evidence, clarity, and preparation.</p>

        {!session ? (
          <form onSubmit={startInterview} className="grid md:grid-cols-2 gap-5">
            <div>
              <label htmlFor="mock-name" className="block font-medium mb-2">Your name</label>
              <input id="mock-name" value={candidateName} onChange={(event) => setCandidateName(event.target.value)} className={fieldClass} placeholder="e.g. Alex Morgan" required maxLength={100} />
            </div>
            <div>
              <label htmlFor="mock-role" className="block font-medium mb-2">Role you are preparing for</label>
              <input id="mock-role" value={roleTitle} onChange={(event) => setRoleTitle(event.target.value)} className={fieldClass} placeholder="e.g. Junior Data Analyst" required maxLength={160} />
            </div>
            <div>
              <label htmlFor="mock-skills" className="block font-medium mb-2">Required skills</label>
              <input id="mock-skills" value={skills} onChange={(event) => setSkills(event.target.value)} className={fieldClass} placeholder="SQL, Python, communication" required />
              <p className="text-xs text-gray-400 mt-2">Separate skills with commas.</p>
            </div>
            <div>
              <label htmlFor="mock-count" className="block font-medium mb-2">Interview length</label>
              <select id="mock-count" value={questionCount} onChange={(event) => setQuestionCount(event.target.value)} className={fieldClass}>
                <option value={3}>3 questions · quick practice</option>
                <option value={5}>5 questions · standard</option>
                <option value={8}>8 questions · full practice</option>
              </select>
            </div>
            <div className="md:col-span-2">
              <label htmlFor="mock-description" className="block font-medium mb-2">Job description or role description</label>
              <textarea id="mock-description" rows={6} value={roleDescription} onChange={(event) => setRoleDescription(event.target.value)} className={fieldClass} placeholder="Paste the responsibilities, requirements, and context for the role..." required minLength={30} maxLength={30000} />
            </div>
            {error && <p role="alert" className="md:col-span-2 text-rose-300">{error}</p>}
            <div className="md:col-span-2">
              <button type="submit" disabled={loading || skills.split(",").filter((skill) => skill.trim()).length === 0} className="bg-gradient-to-r from-violet-500 to-blue-500 px-7 py-3 rounded-xl font-semibold transition hover:brightness-110 disabled:opacity-50">
                {loading ? "Preparing your interview..." : "Start mock interview"}
              </button>
            </div>
          </form>
        ) : (
          <div className="grid lg:grid-cols-[1.4fr_0.8fr] gap-6">
            <div className="bg-black/20 border border-white/10 rounded-2xl p-5 md:p-7">
              <div className="flex flex-wrap justify-between gap-3 text-sm text-gray-400 mb-5">
                <span>{candidateName} · {roleTitle}</span>
                {!summary && <span>Question {session.question_number} of {questionCount}</span>}
              </div>
              {!summary ? (
                <form onSubmit={submitAnswer}>
                  <div className="flex items-start gap-3 mb-5">
                    <h3 className="flex-1 text-xl md:text-2xl font-semibold leading-relaxed">{session.question}</h3>
                    <button
                      type="button"
                      onClick={readQuestionAloud}
                      disabled={!speechOutputSupported || recording}
                      aria-label={isReading ? "Stop reading question aloud" : "Read question aloud"}
                      title={speechOutputSupported ? (isReading ? "Stop reading" : "Read question aloud") : "Speech output is unavailable in this browser"}
                      className="shrink-0 rounded-full border border-white/15 p-2 text-gray-300 transition hover:bg-white/10 hover:text-white disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      {isReading ? <VolumeX size={18} aria-hidden="true" /> : <Volume2 size={18} aria-hidden="true" />}
                    </button>
                  </div>
                  <label htmlFor="mock-answer" className="block font-medium mb-2">Record your answer</label>
                  <div className="flex flex-wrap items-center gap-3 mb-3">
                    <button
                      type="button"
                      onClick={recording ? stopRecording : startRecording}
                      disabled={loading || (!recording && !speechSupported)}
                      aria-pressed={recording}
                      className={`inline-flex items-center gap-2 px-5 py-3 rounded-xl font-semibold border transition disabled:opacity-50 ${recording ? "border-rose-400/60 bg-rose-500/15 text-rose-200" : "border-white/20 hover:bg-white/10"}`}
                    >
                      {recording ? <Square size={17} /> : <Mic size={18} />}
                      {recording ? "Stop recording" : "Start recording"}
                    </button>
                    <label htmlFor="recognition-language" className="sr-only">Speech recognition language</label>
                    <select
                      id="recognition-language"
                      value={recognitionLanguage}
                      onChange={(event) => setRecognitionLanguage(event.target.value)}
                      disabled={recording || loading || !speechSupported}
                      className="bg-black/30 border border-white/10 rounded-xl px-3 py-3 text-sm text-white disabled:opacity-50"
                    >
                      <option value="en-IN">English (India)</option>
                      <option value="en-US">English (US)</option>
                      <option value="hi-IN">Hindi</option>
                    </select>
                    <span aria-live="polite" className={`text-sm ${recording ? "text-rose-200" : "text-gray-400"}`}>
                      {recording ? "Listening… speak your answer, then stop the recording." : speechSupported ? "Record your answer; the transcript will appear below." : "Voice input is unavailable in this browser. Try Chrome or Edge."}
                    </span>
                  </div>
                  <p className="text-xs text-gray-400 mb-4">Your browser may send audio to its speech recognition service. Only the transcript is sent to EnggBot when you submit your answer.</p>
                  {speechError && <p role="alert" className="text-sm text-rose-300 mb-3">{speechError}</p>}
                  <textarea
                    id="mock-answer"
                    rows={8}
                    value={answer}
                    onChange={(event) => setAnswer(event.target.value)}
                    className={fieldClass}
                    placeholder={speechSupported ? "Your voice transcript will appear here. You can review or edit it before submitting." : "Voice input is unavailable here. You can type your answer instead."}
                    required
                    maxLength={10000}
                  />
                  {error && <p role="alert" className="mt-4 text-rose-300">{error}</p>}
                  <button type="submit" disabled={loading || recording || !answer.trim()} className="mt-5 bg-gradient-to-r from-violet-500 to-blue-500 px-7 py-3 rounded-xl font-semibold disabled:opacity-50">
                    {loading ? "Reviewing your answer..." : recording ? "Stop recording to submit" : "Submit answer"}
                  </button>
                </form>
              ) : (
                <div>
                  <h3 className="text-2xl font-semibold mb-3">Interview complete</h3>
                  <p className="text-gray-300 mb-6">Your average answer score is <strong className="text-white">{summary.average_score}/100</strong>.</p>
                  <h4 className="font-semibold text-emerald-200 mb-2">Strengths</h4>
                  <ul className="list-disc pl-5 text-gray-300 space-y-1 mb-5">{summary.strengths.map((item, index) => <li key={index}>{item}</li>)}</ul>
                  <h4 className="font-semibold text-amber-200 mb-2">Next areas to practice</h4>
                  <ul className="list-disc pl-5 text-gray-300 space-y-1">{summary.improvements.length ? summary.improvements.map((item, index) => <li key={index}>{item}</li>) : <li>Keep practicing concise examples tied to the role requirements.</li>}</ul>
                  <button type="button" onClick={resetInterview} className="mt-6 px-6 py-3 rounded-xl border border-white/20 hover:bg-white/10">Start another interview</button>
                </div>
              )}
            </div>

            <aside className="glass rounded-2xl p-5 md:p-6">
              <h3 className="font-semibold text-lg mb-3">Answer feedback</h3>
              {!aiAvailable && <p className="text-sm text-amber-200 mb-4">Gemini is unavailable, so this round is using a guided checklist. Add a valid GEMINI_API_KEY in the backend .env file to enable AI-generated questions and evaluations.</p>}
              {!evaluation ? (
                <p className="text-sm text-gray-400">After each answer, you’ll see a score, strengths, and specific ways to improve it.</p>
              ) : (
                <>
                  <p className="text-4xl font-bold text-cyan-200 mb-4">{evaluation.score}<span className="text-base text-gray-400"> / 100</span></p>
                  <h4 className="text-sm font-semibold text-emerald-200 mb-2">What worked</h4>
                  <ul className="text-sm text-gray-300 space-y-2 mb-5">{evaluation.strengths.map((item, index) => <li key={index}>• {item}</li>)}</ul>
                  <h4 className="text-sm font-semibold text-amber-200 mb-2">Try next time</h4>
                  <ul className="text-sm text-gray-300 space-y-2">{evaluation.improvements.length ? evaluation.improvements.map((item, index) => <li key={index}>• {item}</li>) : <li>• Continue supporting your answers with specific outcomes.</li>}</ul>
                </>
              )}
            </aside>
          </div>
        )}
      </div>
    </div>
  );
}


