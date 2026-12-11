import { useState } from "react";
import { ArrowRight, Bot, Sparkles } from "lucide-react";
import API from "../services/api";
import { useAuth } from "../context/AuthContext";

const inputClass = "w-full rounded-xl border border-white/10 bg-slate-950/50 px-4 py-3 text-white placeholder:text-slate-500 outline-none transition focus:border-violet-400 focus:ring-2 focus:ring-violet-400/30";

function getErrorMessage(error) {
  const detail = error.response?.data?.detail;
  if (typeof detail === "string") return detail;
  if (Array.isArray(detail) && detail[0]?.msg) return detail[0].msg;
  if (!error.response) return "Could not reach EnggBot. Check that the backend is running, then try again.";
  return "Your account request could not be completed. Please check the details and try again.";
}

export default function AuthScreen() {
  const { authenticate } = useAuth();
  const [mode, setMode] = useState("login");
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [college, setCollege] = useState("");
  const [degree, setDegree] = useState("");
  const [graduationYear, setGraduationYear] = useState("");
  const [targetRole, setTargetRole] = useState("");
  const [skills, setSkills] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const isRegister = mode === "register";

  const submit = async (event) => {
    event.preventDefault();
    setError("");
    if (isRegister && password !== confirmPassword) {
      setError("The passwords do not match.");
      return;
    }

    setLoading(true);
    try {
      const payload = isRegister
        ? {
            full_name: fullName.trim(),
            email: email.trim(),
            password,
            college: college.trim(),
            degree: degree.trim(),
            graduation_year: graduationYear ? Number(graduationYear) : null,
            target_role: targetRole.trim(),
            skills: skills.split(",").map((skill) => skill.trim()).filter(Boolean),
          }
        : { email: email.trim(), password };
      const response = await API.post(`/auth/${isRegister ? "register" : "login"}`, payload);
      authenticate(response.data);
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="min-h-screen gradient-bg text-white flex items-center justify-center px-4 py-10">
      <div className="w-full max-w-5xl grid lg:grid-cols-[0.9fr_1.1fr] overflow-hidden rounded-[32px] border border-white/10 bg-slate-950/35 shadow-2xl backdrop-blur-xl">
        <section className="hidden lg:flex flex-col justify-between bg-gradient-to-br from-violet-500/20 via-slate-950/40 to-cyan-500/10 p-10">
          <div>
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-violet-500 to-blue-500 flex items-center justify-center mb-8">
              <Bot size={25} />
            </div>
            <p className="text-sm uppercase tracking-[0.22em] text-violet-200 mb-4">EnggBot · AI Career Mentor</p>
            <h1 className="hero-title text-4xl font-bold leading-tight">Build your next step with a clear plan.</h1>
            <p className="mt-5 text-slate-300 leading-relaxed">Save your career profile and pick up your preparation tools whenever you return.</p>
          </div>
          <div className="flex items-center gap-3 text-sm text-slate-300">
            <Sparkles size={17} className="text-cyan-300" />
            <span>One profile for your career preparation</span>
          </div>
        </section>

        <section className="p-6 sm:p-9 md:p-11">
          <div className="lg:hidden flex items-center gap-3 mb-8">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-violet-500 to-blue-500 flex items-center justify-center"><Bot size={22} /></div>
            <span className="logo-font text-2xl">EnggBot</span>
          </div>
          <p className="text-sm uppercase tracking-[0.18em] text-violet-300 mb-3">{isRegister ? "Create your profile" : "Welcome back"}</p>
          <h2 className="text-3xl font-bold mb-2">{isRegister ? "Create an account" : "Sign in to EnggBot"}</h2>
          <p className="text-slate-400 mb-7">{isRegister ? "Save your basic details and career goals." : "Your saved career profile is waiting for you."}</p>

          <form onSubmit={submit} className="space-y-4">
            {isRegister && (
              <>
                <div>
                  <label htmlFor="account-name" className="block text-sm font-medium mb-2">Full name</label>
                  <input id="account-name" autoComplete="name" value={fullName} onChange={(event) => setFullName(event.target.value)} className={inputClass} required minLength={2} maxLength={100} placeholder="Your name" />
                </div>
              </>
            )}
            <div>
              <label htmlFor="account-email" className="block text-sm font-medium mb-2">Email address</label>
              <input id="account-email" type="email" autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} className={inputClass} required maxLength={254} placeholder="you@example.com" />
            </div>
            <div>
              <label htmlFor="account-password" className="block text-sm font-medium mb-2">Password</label>
              <input id="account-password" type="password" autoComplete={isRegister ? "new-password" : "current-password"} value={password} onChange={(event) => setPassword(event.target.value)} className={inputClass} required minLength={isRegister ? 8 : 1} maxLength={128} placeholder={isRegister ? "At least 8 characters" : "Your password"} />
            </div>
            {isRegister && (
              <>
                <div>
                  <label htmlFor="account-confirm-password" className="block text-sm font-medium mb-2">Confirm password</label>
                  <input id="account-confirm-password" type="password" autoComplete="new-password" value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} className={inputClass} required minLength={8} maxLength={128} placeholder="Enter your password again" />
                </div>
                <div className="grid sm:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="account-college" className="block text-sm font-medium mb-2">College <span className="text-slate-500">(optional)</span></label>
                    <input id="account-college" autoComplete="organization" value={college} onChange={(event) => setCollege(event.target.value)} className={inputClass} maxLength={160} placeholder="College or university" />
                  </div>
                  <div>
                    <label htmlFor="account-degree" className="block text-sm font-medium mb-2">Degree / branch <span className="text-slate-500">(optional)</span></label>
                    <input id="account-degree" value={degree} onChange={(event) => setDegree(event.target.value)} className={inputClass} maxLength={160} placeholder="e.g. B.Tech Computer Science" />
                  </div>
                </div>
                <div className="grid sm:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="account-year" className="block text-sm font-medium mb-2">Graduation year <span className="text-slate-500">(optional)</span></label>
                    <input id="account-year" type="number" min={1950} max={2100} value={graduationYear} onChange={(event) => setGraduationYear(event.target.value)} className={inputClass} placeholder="e.g. 2027" />
                  </div>
                  <div>
                    <label htmlFor="account-role" className="block text-sm font-medium mb-2">Target role <span className="text-slate-500">(optional)</span></label>
                    <input id="account-role" value={targetRole} onChange={(event) => setTargetRole(event.target.value)} className={inputClass} maxLength={160} placeholder="e.g. Backend Developer" />
                  </div>
                </div>
                <div>
                  <label htmlFor="account-skills" className="block text-sm font-medium mb-2">Skills <span className="text-slate-500">(optional)</span></label>
                  <input id="account-skills" value={skills} onChange={(event) => setSkills(event.target.value)} className={inputClass} placeholder="Python, SQL, React" />
                </div>
              </>
            )}

            {error && <p role="alert" className="rounded-xl border border-rose-400/20 bg-rose-500/10 p-3 text-sm text-rose-200">{error}</p>}
            <button type="submit" disabled={loading} className="w-full flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-violet-500 to-blue-500 px-5 py-3.5 font-semibold transition hover:brightness-110 disabled:cursor-wait disabled:opacity-60">
              {loading ? (isRegister ? "Creating account..." : "Signing in...") : (isRegister ? "Create account" : "Sign in")}
              {!loading && <ArrowRight size={18} />}
            </button>
          </form>

          <p className="mt-6 text-center text-sm text-slate-400">
            {isRegister ? "Already have an account?" : "New to EnggBot?"}{" "}
            <button type="button" onClick={() => { setMode(isRegister ? "login" : "register"); setError(""); }} className="font-semibold text-cyan-200 hover:text-white">
              {isRegister ? "Sign in" : "Create an account"}
            </button>
          </p>
          {isRegister && <p className="mt-5 text-center text-xs text-slate-500">Passwords are stored as one-way hashes. Profile fields are saved in EnggBot’s local account database.</p>}
        </section>
      </div>
    </main>
  );
}
