
import React from 'react';
import { topics } from '../constants';
import { BookOpen, Play } from 'lucide-react';

interface QuizSetupProps {
  topic: string;
  setTopic: (topic: string) => void;
  onStart: () => void;
}

export const QuizSetup: React.FC<QuizSetupProps> = ({ topic, setTopic, onStart }) => {
  return (
    <div className="text-center bg-slate-800 p-8 rounded-2xl shadow-2xl max-w-lg w-full">
      <h1 className="text-5xl font-black text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 to-rose-500 mb-2">
        Contact Quiz
      </h1>
      <p className="text-slate-400 mb-8">An AI-Powered Trivia Challenge</p>

      <div className="mb-6">
        <label htmlFor="topic-select" className="block text-lg font-semibold mb-2 text-slate-300">
          <BookOpen className="inline-block mr-2 h-5 w-5" />
          Choose your Topic
        </label>
        <select
          id="topic-select"
          value={topic}
          onChange={(e) => setTopic(e.target.value)}
          className="w-full p-3 bg-slate-700 text-white rounded-lg border-2 border-slate-600 focus:border-cyan-500 focus:ring-cyan-500 transition"
        >
          {topics.map((t) => (
            <option key={t} value={t}>
              {t}
            </option>
          ))}
        </select>
      </div>

      <button
        onClick={onStart}
        className="w-full flex items-center justify-center gap-2 px-8 py-4 bg-cyan-600 hover:bg-cyan-500 text-white font-bold rounded-lg shadow-lg transition-transform transform hover:scale-105"
      >
        <Play className="h-6 w-6" />
        Start Game
      </button>
       <div className="mt-8 text-sm text-slate-500">
            <p className="font-bold">How to Play:</p>
            <p>1. Answer a question correctly to claim a letter.</p>
            <p>2. After a correct answer, you can 'contact' an adjacent letter to chain another answer.</p>
            <p>3. Win by creating a continuous path from your designated sides of the board.</p>
            <p>Your Goal: Top to Bottom. AI's Goal: Left to Right.</p>
        </div>
    </div>
  );
};
