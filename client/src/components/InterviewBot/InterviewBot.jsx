import React, { useState, useRef, useEffect } from "react";
import { motion } from "framer-motion";
import axios from "axios";
import { Volume2, Mic, Send, Plus, Trash2, Menu, X, Square } from "lucide-react";
import { useAuth } from "../../services/AuthService";
import { toast, ToastContainer } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";

export default function InterviewBot() {
  const { user } = useAuth();
  const [topic, setTopic] = useState("");
  const [sessionId, setSessionId] = useState(null);
  const [chatHistory, setChatHistory] = useState([]);
  const [answer, setAnswer] = useState("");
  const [loading, setLoading] = useState(false);
  const [interviewHistory, setInterviewHistory] = useState([]);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [isMobile, setIsMobile] = useState(false);
  const [isListening, setIsListening] = useState(false);

  const chatContainerRef = useRef(null);
  const textAreaRef = useRef(null);
  const synthRef = useRef(window.speechSynthesis);
  const recognitionRef = useRef(null);
  const answerRef = useRef("");
  const pendingVoiceSubmitRef = useRef(false);

  const url = import.meta.env.VITE_serverUrl;

  useEffect(() => {
    if (chatContainerRef.current) {
      chatContainerRef.current.scrollTop = chatContainerRef.current.scrollHeight;
    }
  }, [chatHistory]);

  useEffect(() => {
    if (user?.email) fetchInterviewHistory();
    if (window.innerWidth <= 768) {
      setIsMobile(true);
    }
  }, [user?.email]);

  useEffect(() => {
    answerRef.current = answer;
  }, [answer]);

  useEffect(() => {
    return () => {
      recognitionRef.current?.stop();
      synthRef.current?.cancel();
    };
  }, []);

  const fetchInterviewHistory = async () => {
    try {
      const res = await axios.get(url + "interview?email=" + user.email);
      setInterviewHistory(res.data);
      if (res.data.length > 0) loadPreviousInterview(res.data[0]);
    } catch (error) {
      console.error("Error fetching interview history:", error);
    }
  };

  const toggleSpeak = () => {
    if (!chatHistory.length) return;
    const lastAIMessage = chatHistory.filter((msg) => msg.role === "AI").pop()?.content;
    if (!lastAIMessage) return;

    if (isSpeaking) {
      synthRef.current.cancel();
      setIsSpeaking(false);
    } else {
      const utterance = new SpeechSynthesisUtterance(lastAIMessage);
      utterance.onend = () => setIsSpeaking(false);
      synthRef.current.speak(utterance);
      setIsSpeaking(true);
    }
  };

  const startListening = () => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;

    if (!SpeechRecognition) {
      alert("Speech Recognition is not supported in your browser.");
      return;
    }

    if (isListening) return;

    const recognition = new SpeechRecognition();
    const startingText = answer.trim();

    pendingVoiceSubmitRef.current = false;
    recognitionRef.current = recognition;
    recognition.lang = "en-US";
    recognition.continuous = true;
    recognition.interimResults = true;

    recognition.onresult = (event) => {
      let transcript = "";

      for (let i = 0; i < event.results.length; i++) {
        transcript += event.results[i][0].transcript;
      }

      const updatedAnswer = [startingText, transcript].filter(Boolean).join(" ");
      setAnswer(updatedAnswer);
    };

    recognition.onerror = (event) => {
      console.error("Speech Recognition Error:", event.error);
      toast.error("Microphone recording failed. Please try again.");
      setIsListening(false);
    };

    recognition.onend = () => {
      setIsListening(false);
      recognitionRef.current = null;

      if (pendingVoiceSubmitRef.current) {
        pendingVoiceSubmitRef.current = false;
        submitAnswer(answerRef.current);
      }
    };

    setIsListening(true);
    recognition.start();
  };

  const stopListeningAndSubmit = () => {
    if (!recognitionRef.current) {
      submitAnswer();
      return;
    }

    pendingVoiceSubmitRef.current = true;
    recognitionRef.current.stop();
  };

  const startInterview = async () => {
    if (!topic.trim()) {
      toast.warn("Please enter a topic!");
      return;
    }
    setLoading(true);
    try {
      const res = await axios.post(url + "start-interview", {
        email: user.email,
        topic,
      });
      const newInterview = {
        sessionId: res.data.sessionId,
        topic,
        email: user.email,
        timestamp: new Date().toISOString(),
        chatHistory: [{ role: "AI", content: res.data.question }],
      };

      setSessionId(res.data.sessionId);
      setChatHistory(newInterview.chatHistory);
      setInterviewHistory([newInterview, ...interviewHistory]);
      setTopic("");

      await axios.post(url + "save-interview", newInterview);
      fetchInterviewHistory();
    } catch (error) {
      console.error("Error starting interview:", error);
      toast.error("Enter topic related to computer science only!", {
        position: "top-center",
      });
    }
    setLoading(false);
  };

  const submitAnswer = async (answerToSubmit = answerRef.current) => {
    const submittedAnswer = answerToSubmit.trim();

    if (!submittedAnswer) {
      toast.warn("Answer cannot be empty!");
      return;
    }
    setLoading(true);
    try {
      const res = await axios.post(url + "answer", { sessionId, answer: submittedAnswer });

      const updatedChatHistory = [
        ...chatHistory,
        { role: "User", content: submittedAnswer },
        { role: "AI", content: res.data.followUpQuestion },
      ];

      setChatHistory(updatedChatHistory);
      setAnswer("");

      await axios.post(url + "update-interview", {
        sessionId,
        email: user.email,
        chatHistory: updatedChatHistory,
      });

      setInterviewHistory((prevHistory) =>
        prevHistory.map((intv) =>
          intv.sessionId === sessionId ? { ...intv, chatHistory: updatedChatHistory } : intv
        )
      );
    } catch (error) {
      console.error("Error submitting answer:", error);
      toast.error("Failed to submit answer!");
    }
    setLoading(false);
  };

  const deleteInterview = async (sessionId) => {  
    try {
      await axios.delete(url + "delete-interview?sessionId=" + sessionId + "&email=" + user.email);
      setInterviewHistory(interviewHistory.filter((interview) => interview.sessionId !== sessionId));
      fetchInterviewHistory();
      toast.success("Interview deleted successfully!");
    } catch (error) {
      console.error("Error deleting interview:", error);
      toast.error("Failed to delete interview!");
    }
  };

  const loadPreviousInterview = (interview) => {
    setSessionId(interview.sessionId);
    setChatHistory(interview.chatHistory);
    if (isMobile) setSidebarOpen(false); // Auto-close on small screens
  };

  const handleKeyDown = (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      submitAnswer();
    }
  };

  const toggleSidebar = () => setSidebarOpen(!sidebarOpen);

  return (
    <div className="flex h-screen relative">
      <ToastContainer position="top-right" autoClose={3000} />

      {/* Sidebar */}
      <div
        className={`fixed lg:w-64 w-64 bg-gray-900 text-white p-4 flex flex-col transition-transform transform ${
          sidebarOpen ? "translate-x-0" : "-translate-x-full"
        } lg:translate-x-0 lg:block z-30 h-full`}
      >
        {/* Cross icon only on small screens */}
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-lg font-bold">Interview History</h2>
          <button onClick={toggleSidebar} className="lg:hidden text-white">
            <X size={20} />
          </button>
        </div>

        <button onClick={() => setSessionId(null)} className="mb-4 bg-gray-500 p-2 rounded-lg flex items-center">
          <Plus size={16} className="mr-2" />
          Start New Interview
        </button>
        <div className="space-y-2 overflow-y-auto flex-1">
          {interviewHistory.map((interview, index) => (
            <div key={index} className="flex items-center justify-between bg-gray-700 p-2 rounded-lg">
              <button className="text-left flex-1" onClick={() => loadPreviousInterview(interview)}>
                {interview.topic}
              </button>
              <button onClick={() => deleteInterview(interview.sessionId)} className="text-red-500">
                <Trash2 size={16} />
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 flex flex-col p-6 lg:ml-64 relative">
        <div className="flex items-center justify-center mb-4 relative">
          <button onClick={toggleSidebar} className="lg:hidden text-gray-500 absolute left-0">
            {sidebarOpen ? <X size={24} /> : <Menu size={24} />}
          </button>
          <motion.h1 className="text-2xl md:text-3xl font-bold text-center">🎤 AI Interview Simulator</motion.h1>
        </div>

        {!sessionId ? (
          <div className="max-w-xl bg-white p-6 rounded-xl shadow-lg border">
            <label className="block text-lg font-medium mb-2">Enter Topic:</label>
            <input
              type="text"
              placeholder="e.g., Java"
              className="w-full p-3 rounded-lg border"
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
            />
            <button onClick={startInterview} className="mt-4 w-full bg-black text-white p-3 rounded-lg">
              {loading ? "Starting..." : "Start Interview"}
            </button>
          </div>
        ) : (
          <div className="flex flex-col flex-1 bg-white rounded-xl shadow-lg border overflow-hidden">
            <div ref={chatContainerRef} className="flex-1 overflow-y-auto p-4 space-y-2">
              {chatHistory.map((msg, index) => (
                <div
                  key={index}
                  className={`p-3 rounded-lg ${
                    msg.role === "AI" ? "bg-gray-300 flex justify-between" : "bg-gray-100"
                  }`}
                >
                  <strong>{msg.role}:</strong> {msg.content}
                  {msg.role === "AI" && (
                    <button onClick={toggleSpeak}>
                      <Volume2 size={20} />
                    </button>
                  )}
                </div>
              ))}
            </div>

            {/* Footer Input */}
            <div className="border-t p-4 bg-gray-50 flex items-center gap-2">
              <textarea
                ref={textAreaRef}
                className="flex-1 p-2 resize-none rounded-md border focus:outline-none"
                rows={2}
                placeholder={isListening ? "Listening..." : "Type your answer..."}
                value={answer}
                onChange={(e) => setAnswer(e.target.value)}
                onKeyDown={handleKeyDown}
              />
              {isListening ? (
                <button
                  onClick={stopListeningAndSubmit}
                  className="p-2 rounded-md bg-red-600 text-white"
                  title="Stop recording and send"
                  disabled={loading}
                >
                  <Square size={24} />
                </button>
              ) : (
                <button
                  onClick={startListening}
                  className="p-2 rounded-md hover:bg-gray-200"
                  title="Record answer"
                  disabled={loading}
                >
                  <Mic size={24} />
                </button>
              )}
              <button onClick={() => submitAnswer()} disabled={loading || isListening}>
                <Send size={24} />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

