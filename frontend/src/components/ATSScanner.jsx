import { useState } from "react";
import API from "../services/api";

const panelClass = "glass p-6 md:p-8 rounded-3xl";
const fieldClass = "w-full bg-black/30 border border-white/10 rounded-xl p-3 text-white placeholder:text-gray-500 focus:outline-none focus:ring-2 focus:ring-violet-400";

export default function ATSScanner() {
  const [file, setFile] = useState(null);
  const [jobDescription, setJobDescription] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");

  const scanResume = async (event) => {
    event.preventDefault();
    if (!file || !jobDescription.trim()) {
      setError("Choose a PDF resume and add the job description to compare against.");
      return;
    }

    setLoading(true);
    setError("");
    setResult(null);
    try {
      const formData = new FormData();
      formData.append("file", file);
      const upload = await API.post("/ats/upload", formData);
      const response = await API.post("/ats/check", {
        resume_text: upload.data.resume_text,
        job_description: jobDescription.trim(),
      });
      setResult(response.data);
    } catch (err) {
      setError(
        err.response?.data?.detail ||
          (err.response
            ? `Resume scan failed (${err.response.status}). Please check the PDF and try again.`
            : "Could not reach the backend. Make sure it is running at http://127.0.0.1:8000."),
      );
    } finally {
      setLoading(false);
    }
  };

  const scoreColor = result?.ats_score >= 75
    ? "text-emerald-300"
    : result?.ats_score >= 50
      ? "text-amber-300"
      : "text-rose-300";

  return (
    <div className="max-w-6xl mx-auto grid lg:grid-cols-2 gap-6 md:gap-8">
      <form onSubmit={scanResume} className={panelClass}>
        <p className="text-sm uppercase tracking-[0.2em] text-violet-300 mb-3">Resume readiness</p>
        <h2 className="text-3xl md:text-4xl font-bold mb-3">ATS Scanner</h2>
        <p className="text-gray-300 mb-6">Compare your resume with a specific job description to see which requirements it covers.</p>

        <label htmlFor="ats-file" className="block font-medium mb-2">Resume PDF</label>
        <input
          id="ats-file"
          type="file"
          accept="application/pdf,.pdf"
          onChange={(event) => {
            setFile(event.target.files?.[0] || null);
            setResult(null);
            setError("");
          }}
          className="block w-full text-sm text-gray-300 mb-5"
        />
        {file && <p className="text-sm text-gray-400 -mt-3 mb-5">Selected: {file.name}</p>}

        <label htmlFor="ats-job-description" className="block font-medium mb-2">Job description</label>
        <textarea
          id="ats-job-description"
          rows={8}
          value={jobDescription}
          onChange={(event) => {
            setJobDescription(event.target.value);
            setResult(null);
          }}
          placeholder="Paste the role requirements and responsibilities here..."
          className={fieldClass}
          required
        />

        {error && <p role="alert" className="mt-4 text-rose-300">{error}</p>}
        <button
          type="submit"
          disabled={loading || !file || !jobDescription.trim()}
          className="mt-5 bg-gradient-to-r from-violet-500 to-blue-500 px-7 py-3 rounded-xl font-semibold transition hover:brightness-110 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {loading ? "Comparing resume..." : "Scan against this job"}
        </button>
      </form>

      <section className={panelClass} aria-live="polite">
        <p className="text-sm uppercase tracking-[0.2em] text-cyan-300 mb-3">Match report</p>
        <h2 className="text-2xl font-bold mb-6">ATS Results</h2>
        {!result ? (
          <p className="text-gray-400">Your score and specific keyword matches will appear here after the scan.</p>
        ) : (
          <>
            <div className="flex items-end gap-3 mb-6">
              <strong className={`text-7xl leading-none ${scoreColor}`}>{result.ats_score}</strong>
              <span className="text-gray-400 pb-2">/ 100</span>
            </div>
            <p className="text-sm text-gray-400 mb-6">
              Compared {result.word_count} resume words with the job description. This score measures text and requirement overlap; review the resume yourself before applying.
            </p>
            <div className="grid sm:grid-cols-2 gap-4 mb-6">
              <div>
                <h3 className="font-semibold text-emerald-200 mb-2">Matched skills</h3>
                <p className="text-sm text-gray-300">{result.matched_skills?.length ? result.matched_skills.join(", ") : "No listed skills matched yet."}</p>
              </div>
              <div>
                <h3 className="font-semibold text-amber-200 mb-2">Skills to address</h3>
                <p className="text-sm text-gray-300">{result.missing_skills?.length ? result.missing_skills.join(", ") : "No required skills were detected in the description."}</p>
              </div>
            </div>
            <div className="mb-6">
              <h3 className="font-semibold mb-2">Suggestions</h3>
              <ul className="space-y-2 text-sm text-gray-300">
                {result.feedback?.map((item, index) => <li key={index} className="bg-white/5 rounded-xl p-3">{item}</li>)}
              </ul>
            </div>
            {result.missing_keywords?.length > 0 && (
              <p className="text-xs text-gray-400">Unmatched job terms: {result.missing_keywords.join(", ")}</p>
            )}
          </>
        )}
      </section>
    </div>
  );
}
