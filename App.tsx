
import React, { useState, useCallback } from 'react';
import { GoogleGenAI, Type } from "@google/genai";
import { GameBoard } from './components/GameBoard';
import { QuizSetup } from './components/QuizSetup';
import { AuthPage } from './components/AuthPage';
import { GameState, QuizData } from './types';
import { LoaderCircle } from 'lucide-react';
import { topics } from './constants';

const App: React.FC = () => {
  const [gameState, setGameState] = useState<GameState>('AUTH');
  const [quizData, setQuizData] = useState<QuizData[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [currentTopic, setCurrentTopic] = useState<string>(topics[0]);
  const [username, setUsername] = useState<string>('Player');

  const handleLogin = (name: string) => {
    setUsername(name);
    setGameState('SETUP');
  };

  const generateQuiz = useCallback(async (topic: string) => {
    setError(null);
    setGameState('LOADING');
    try {
      if (!process.env.API_KEY) {
        throw new Error("API key not found. Please set the API_KEY environment variable.");
      }
      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
      
      const prompt = `Generate a 5x5 grid of 25 unique single letters. For each letter, create a challenging trivia question about '${topic}' along with its correct answer. Ensure the questions are distinct and span various aspects of the topic. The answer should be concise.`;

      const response = await ai.models.generateContent({
        model: "gemini-2.5-flash",
        contents: prompt,
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                letter: {
                  type: Type.STRING,
                  description: 'A single, unique letter for the grid.',
                },
                question: {
                  type: Type.STRING,
                  description: 'The trivia question associated with the letter.',
                },
                answer: {
                  type: Type.STRING,
                  description: 'The correct answer to the question.',
                },
              },
              required: ["letter", "question", "answer"],
            },
          },
        },
      });

      const parsedData = JSON.parse(response.text);
      
      if (!Array.isArray(parsedData) || parsedData.length !== 25) {
        throw new Error("AI failed to generate a valid 25-item quiz. Please try again.");
      }

      setQuizData(parsedData);
      setGameState('PLAYING');
    } catch (err) {
      console.error(err);
      let errorMessage = "Failed to generate quiz. The AI might be busy. Please try again in a moment.";
      if (err instanceof Error) {
        errorMessage = err.message;
      }
      setError(errorMessage);
      setGameState('ERROR');
    }
  }, []);

  const handleStartGame = () => {
    generateQuiz(currentTopic);
  };

  const handleRestart = () => {
    setQuizData(null);
    setError(null);
    setGameState('SETUP');
  };

  const renderContent = () => {
    switch (gameState) {
      case 'AUTH':
        return <AuthPage onLogin={handleLogin} />;
      case 'SETUP':
        return <QuizSetup topic={currentTopic} setTopic={setCurrentTopic} onStart={handleStartGame} />;
      case 'LOADING':
        return (
          <div className="flex flex-col items-center justify-center h-screen text-center">
            <LoaderCircle className="w-16 h-16 animate-spin text-cyan-400 mb-4" />
            <h2 className="text-2xl font-bold">Generating Your Quiz...</h2>
            <p className="text-slate-400 mt-2">The AI is crafting questions for '{currentTopic}'. Please wait.</p>
          </div>
        );
      case 'PLAYING':
        if (quizData) {
          return <GameBoard quizData={quizData} onRestart={handleRestart} topic={currentTopic} playerName={username} />;
        }
        return null; // Should not happen
      case 'ERROR':
        return (
          <div className="flex flex-col items-center justify-center h-screen text-center p-4">
            <h2 className="text-2xl font-bold text-red-500">An Error Occurred</h2>
            <p className="text-slate-300 mt-2 max-w-md">{error}</p>
            <button
              onClick={handleRestart}
              className="mt-6 px-6 py-3 bg-cyan-600 hover:bg-cyan-500 text-white font-bold rounded-lg shadow-lg transition-transform transform hover:scale-105"
            >
              Try Again
            </button>
          </div>
        );
      default:
        return <AuthPage onLogin={handleLogin} />;
    }
  };

  return (
    <main className="min-h-screen bg-slate-900 text-white p-4 flex flex-col items-center justify-center">
      {renderContent()}
    </main>
  );
};

export default App;
