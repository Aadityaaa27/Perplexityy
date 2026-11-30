import React from "react";
import { Link } from "react-router";

export default function Home() {
  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col items-center justify-center p-6 selection:bg-teal-500 selection:text-white">
      <div className="max-w-md w-full text-center space-y-6 bg-slate-900/60 p-8 rounded-2xl border border-slate-800 backdrop-blur-sm shadow-2xl">
        <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-teal-500/10 text-teal-400 border border-teal-500/20 text-3xl font-bold shadow-inner">
          ✨
        </div>
        
        <div className="space-y-2">
          <h1 className="text-3xl font-extrabold tracking-tight bg-gradient-to-r from-teal-400 via-cyan-300 to-indigo-400 bg-clip-text text-transparent">
            Welcome to Home
          </h1>
          <p className="text-slate-400 text-sm">
            Welcome to Perplexity clone! Explore features or get started by logging in.
          </p>
        </div>

        <div className="pt-2 flex flex-col sm:flex-row gap-3 justify-center">
          <Link
            to="/login"
            className="px-5 py-2.5 rounded-xl bg-teal-500 hover:bg-teal-400 text-slate-950 font-semibold transition-all duration-200 shadow-lg shadow-teal-500/20 text-center"
          >
            Go to Login
          </Link>
          <Link
            to="/register"
            className="px-5 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-medium transition-all duration-200 border border-slate-700 text-center"
          >
            Register
          </Link>
        </div>
      </div>
    </div>
  );
}
