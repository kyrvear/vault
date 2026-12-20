"use client";
import { useState } from "react";
import { X, AudioWaveform } from "lucide-react";
import { supabase } from "@/lib/supabase";

export default function AuthModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [isSignUp, setIsSignUp] = useState(true);
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    if (isSignUp) {
      const { error: err } = await supabase.auth.signUp({
        email,
        password,
        options: { data: { username } },
      });
      if (err) setError(err.message);
      else onClose();
    } else {
      const { error: err } = await supabase.auth.signInWithPassword({ email, password });
      if (err) setError(err.message);
      else onClose();
    }
    setLoading(false);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
      <form onSubmit={handleSubmit} className="w-full max-w-sm rounded-2xl border border-white/15 bg-card p-6 shadow-2xl">
        <div className="mb-5 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-neon text-black">
              <AudioWaveform size={15} />
            </span>
            <h2 className="text-base font-bold">{isSignUp ? "Create your Vault." : "Sign in to Vault."}</h2>
          </div>
          <button type="button" onClick={onClose} className="text-white/50 hover:text-white">
            <X size={18} />
          </button>
        </div>

        {error && <p className="mb-3 rounded-lg bg-red-500/15 px-3 py-2 text-xs text-red-400">{error}</p>}

        <div className="space-y-3">
          {isSignUp && (
            <input
              required
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="Artist / Display name"
              className="w-full rounded-xl border border-white/10 bg-bg px-4 py-2.5 text-xs outline-none focus:border-neon"
            />
          )}
          <input
            required
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="Email address"
            className="w-full rounded-xl border border-white/10 bg-bg px-4 py-2.5 text-xs outline-none focus:border-neon"
          />
          <input
            required
            type="password"
            minLength={6}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Password (min 6 characters)"
            className="w-full rounded-xl border border-white/10 bg-bg px-4 py-2.5 text-xs outline-none focus:border-neon"
          />
        </div>

        <button
          type="submit"
          disabled={loading}
          className="mt-5 w-full rounded-full bg-neon py-2.5 text-xs font-bold text-black hover:brightness-110 disabled:opacity-50"
        >
          {loading ? "Please wait..." : isSignUp ? "Create Account" : "Sign In"}
        </button>

        <p className="mt-4 text-center text-xs text-white/50">
          {isSignUp ? "Already have an account?" : "Don't have an account?"}{" "}
          <button type="button" onClick={() => setIsSignUp(!isSignUp)} className="font-semibold text-neon hover:underline">
            {isSignUp ? "Sign In" : "Sign Up"}
          </button>
        </p>
      </form>
    </div>
  );
}
