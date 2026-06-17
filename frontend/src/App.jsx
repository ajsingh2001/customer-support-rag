import { useState, useEffect, useRef } from "react";

function App() {
  const [question, setQuestion] = useState("");
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [selectedFile, setSelectedFile] = useState(null);
  const [dragActive, setDragActive] = useState(false);

  const fileInputRef = useRef(null);
  const chatEndRef = useRef(null);

  // Load chat history
  const [messages, setMessages] = useState(() => {
    const savedMessages = localStorage.getItem("chatHistory");
    return savedMessages ? JSON.parse(savedMessages) : [];
  });

  // Save chat history
  useEffect(() => {
    localStorage.setItem("chatHistory", JSON.stringify(messages));
  }, [messages]);

  // Auto Scroll
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({
      behavior: "smooth",
    });
  }, [messages, loading]);

  // Drag & Drop Handlers
  const handleDrop = (e) => {
    e.preventDefault();
    setDragActive(false);

    const file = e.dataTransfer.files[0];

    if (file && file.type === "application/pdf") {
      setSelectedFile(file);
    } else {
      alert("Please upload a PDF file.");
    }
  };

  const handleDragOver = (e) => {
    e.preventDefault();
    setDragActive(true);
  };

  const handleDragLeave = () => {
    setDragActive(false);
  };

  // Upload PDF
  const uploadPdf = async () => {
    if (!selectedFile) {
      alert("Please select a PDF");
      return;
    }

    const formData = new FormData();
    formData.append("file", selectedFile);

    try {
      setUploading(true);

      const response = await fetch(
        "http://127.0.0.1:8000/upload",
        {
          method: "POST",
          body: formData,
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Upload failed");
      }

      alert(data.message || "PDF uploaded successfully");

      setSelectedFile(null);

      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
    } catch (error) {
      console.error(error);
      alert(error.message || "Upload failed");
    } finally {
      setUploading(false);
    }
  };

  // Ask Question
  const askQuestion = async () => {
    if (!question.trim() || loading) return;

    const currentQuestion = question.trim();

    const userMessage = {
      id: Date.now(),
      type: "user",
      text: currentQuestion,
    };

    setMessages((prev) => [...prev, userMessage]);

    setQuestion("");
    setLoading(true);

    try {
      const response = await fetch(
        "http://127.0.0.1:8000/chat",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            question: currentQuestion,
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Request failed");
      }

      const botMessage = {
        id: Date.now() + 1,
        type: "bot",
        answer: data.answer,
        source: data.source,
        score: data.score,
      };

      setMessages((prev) => [...prev, botMessage]);
    } catch (error) {
      console.error(error);

      setMessages((prev) => [
        ...prev,
        {
          id: Date.now() + 2,
          type: "bot",
          answer: "Something went wrong.",
          source: null,
          score: null,
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  // Enter Key Support
  const handleKeyDown = (e) => {
    if (e.key === "Enter" && !loading) {
      askQuestion();
    }
  };

  // Clear Chat
  const clearChat = () => {
    setMessages([]);
    localStorage.removeItem("chatHistory");
  };

  return (
    <div className="min-h-screen bg-slate-100 p-8">
      <div className="max-w-4xl mx-auto">
        <h1 className="text-4xl font-bold text-center mb-8">
          AI Customer Support Assistant
        </h1>

        <div className="bg-white rounded-xl shadow-lg p-6">
          {/* PDF Upload Section */}
          <div className="mb-8">
            <div
              onDrop={handleDrop}
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
              className={`border-2 border-dashed rounded-xl p-8 text-center transition-all duration-300 ${
                dragActive
                  ? "border-blue-500 bg-blue-50"
                  : "border-gray-300 bg-white"
              }`}
            >
              <input
                ref={fileInputRef}
                type="file"
                accept=".pdf"
                id="pdf-upload"
                className="hidden"
                onChange={(e) =>
                  setSelectedFile(e.target.files?.[0] || null)
                }
              />

              <label
                htmlFor="pdf-upload"
                className="cursor-pointer block"
              >
                <div className="text-6xl mb-3">📄</div>

                <h2 className="text-xl font-semibold">
                  Drag & Drop PDF Here
                </h2>

                <p className="text-gray-500 mt-2">
                  or Click to Select PDF
                </p>

                {selectedFile && (
                  <div className="mt-4">
                    <span className="bg-green-100 text-green-700 px-4 py-2 rounded-lg">
                      Selected: {selectedFile.name}
                    </span>
                  </div>
                )}
              </label>
            </div>

            <button
              onClick={uploadPdf}
              disabled={uploading || !selectedFile}
              className="mt-4 bg-green-600 hover:bg-green-700 disabled:bg-green-300 text-white px-6 py-3 rounded-lg transition"
            >
              {uploading ? "Uploading..." : "Upload PDF"}
            </button>
          </div>

          {/* Chat Messages */}
          {(messages.length > 0 || loading) && (
            <div className="max-h-[500px] overflow-y-auto space-y-4 mb-6">
              {messages.map((msg) => (
                <div key={msg.id}>
                  {msg.type === "user" && (
                    <div className="flex justify-end">
                      <div className="bg-blue-600 text-white px-4 py-3 rounded-2xl max-w-[75%] shadow">
                        {msg.text}
                      </div>
                    </div>
                  )}

                  {msg.type === "bot" && (
                    <div className="flex justify-start">
                      <div className="bg-slate-50 border px-4 py-3 rounded-2xl max-w-[85%] shadow-sm">
                        <p className="whitespace-pre-line text-gray-800">
                          {msg.answer}
                        </p>

                        {(msg.source || msg.score !== null) && (
                          <div className="flex gap-2 mt-3 flex-wrap">
                            {msg.source && (
                              <span className="bg-green-100 text-green-800 px-3 py-1 rounded-lg text-sm">
                                📄 {msg.source}
                              </span>
                            )}

                            {msg.score !== null &&
                              msg.score !== undefined && (
                                <span className="bg-purple-100 text-purple-800 px-3 py-1 rounded-lg text-sm">
                                  🎯 Score:{" "}
                                  {Number(msg.score).toFixed(3)}
                                </span>
                              )}
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              ))}

              {/* AI Thinking Animation */}
              {loading && (
                <div className="flex justify-start">
                  <div className="bg-white border shadow-sm px-5 py-4 rounded-2xl">
                    <div className="flex items-center gap-2">
                      <div className="w-3 h-3 bg-blue-500 rounded-full animate-bounce"></div>

                      <div
                        className="w-3 h-3 bg-blue-500 rounded-full animate-bounce"
                        style={{ animationDelay: "0.15s" }}
                      ></div>

                      <div
                        className="w-3 h-3 bg-blue-500 rounded-full animate-bounce"
                        style={{ animationDelay: "0.3s" }}
                      ></div>

                      <span className="ml-2 text-gray-600">
                        AI is thinking...
                      </span>
                    </div>
                  </div>
                </div>
              )}

              <div ref={chatEndRef}></div>
            </div>
          )}

          {/* Chat Input */}
          <div className="flex gap-3">
            <input
              type="text"
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Ask a question..."
              className="flex-1 border rounded-lg px-4 py-3 outline-none focus:ring-2 focus:ring-blue-500"
            />

            <button
              onClick={askQuestion}
              disabled={loading}
              className="bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 text-white px-6 py-3 rounded-lg transition"
            >
              {loading ? "..." : "Send"}
            </button>

            <button
              onClick={clearChat}
              className="bg-red-500 hover:bg-red-600 text-white px-6 py-3 rounded-lg transition"
            >
              Clear
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default App;