import React, { useState, useEffect, useRef } from 'react';
import { 
  Home, 
  PlayCircle, 
  BookOpen, 
  Trophy, 
  User, 
  Search, 
  Bell, 
  ChevronRight, 
  Clock, 
  CheckCircle,
  TrendingUp,
  Award,
  ArrowLeft,
  ChevronLeft,
  Lock,
  LogOut,
  FileText,
  Download,
  Sparkles,
  MessageSquare,
  Send,
  Loader2,
  AlertCircle,
  Info,
  Layers,
  PlusCircle,
  Settings,
  UserPlus,
  ShieldCheck,
  Timer
} from 'lucide-react';

// Gemini API Configuration
const apiKey = "";
const GEMINI_MODEL = "gemini-2.5-flash-preview-09-2025";

const App = () => {
  // --- Auth & User States ---
  const [authMode, setAuthMode] = useState('login'); 
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const [currentUser, setCurrentUser] = useState(null);
  
  const [registeredUsers, setRegisteredUsers] = useState(() => {
    const saved = localStorage.getItem('jem_users_v2');
    return saved ? JSON.parse(saved) : [
      { name: "Demo User", phone: "0000000000", password: "password", role: "user" }
    ];
  });

  // --- Dashboard States ---
  const [activeTab, setActiveTab] = useState('Home');
  const [quizStarted, setQuizStarted] = useState(false);
  const [selectedSubject, setSelectedSubject] = useState(null);
  const [currentQuestion, setCurrentQuestion] = useState(0);
  const [score, setScore] = useState(0);
  const [showResult, setShowResult] = useState(false);
  const [userAnswers, setUserAnswers] = useState({});
  const [activeQuestions, setActiveQuestions] = useState([]);
  
  // --- Advance Timer States ---
  const [timeLeft, setTimeLeft] = useState(900); // 15 minutes in seconds
  const timerRef = useRef(null);

  // AI States
  const [aiLoading, setAiLoading] = useState(false);
  const [aiResponse, setAiResponse] = useState("");
  const [userQuery, setUserQuery] = useState("");
  const [aiChat, setAiChat] = useState([]);

  // Admin States
  const [newQuestion, setNewQuestion] = useState({
    subject: 'Jharkhand GK',
    question: '',
    options: ['', '', '', ''],
    correct: 0
  });

  // Question Bank
  const [questionBank, setQuestionBank] = useState(() => {
    const saved = localStorage.getItem('jem_questions_v2');
    return saved ? JSON.parse(saved) : {
      "Jharkhand GK": [
        { id: 1, question: "Jharkhand ka sthapna diwas kab hai?", options: ["15 Nov 2000", "15 Aug 1947", "26 Jan 1950", "1 Nov 2000"], correct: 0 },
        { id: 2, question: "Jharkhand ki rajdhani kahan hai?", options: ["Jamshedpur", "Dhanbad", "Ranchi", "Dumka"], correct: 2 },
      ],
      "Khortha Language": [
        { id: 1, question: "Khortha bhasha parivar kaisa hai?", options: ["Arya", "Dravid", "Austric", "Chini"], correct: 0 },
      ],
      "Hindi Language": [
        { id: 1, question: "Vyakaran ke kitne bhed hain?", options: ["2", "3", "5", "8"], correct: 2 },
      ],
      "Default": [
        { id: 1, question: "Practice Question: Jharkhand ke CM kaun hain?", options: ["Hemant Soren", "Arjun Munda", "Babulal Marandi", "Raghubar Das"], correct: 0 },
      ]
    };
  });

  // Persistence
  useEffect(() => { localStorage.setItem('jem_users_v2', JSON.stringify(registeredUsers)); }, [registeredUsers]);
  useEffect(() => { localStorage.setItem('jem_questions_v2', JSON.stringify(questionBank)); }, [questionBank]);

  // --- Advance Timer Logic ---
  useEffect(() => {
    if (quizStarted && !showResult) {
      timerRef.current = setInterval(() => {
        setTimeLeft((prev) => {
          if (prev <= 1) {
            clearInterval(timerRef.current);
            finishQuiz(); // Auto submit
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    } else {
      clearInterval(timerRef.current);
    }
    return () => clearInterval(timerRef.current);
  }, [quizStarted, showResult]);

  const formatTime = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  // --- Handlers ---
  const handleSignUp = (e) => {
    e.preventDefault();
    const name = e.target.name.value;
    const phone = e.target.phone.value;
    const password = e.target.password.value;
    if (registeredUsers.find(u => u.phone === phone)) { alert("Number already registered!"); return; }
    setRegisteredUsers([...registeredUsers, { name, phone, password, role: 'user' }]);
    alert("Registered! Please login.");
    setAuthMode('login');
  };

  const handleLogin = (e) => {
    e.preventDefault();
    const user = registeredUsers.find(u => u.phone === e.target.phone.value && u.password === e.target.password.value);
    if (user) { setCurrentUser(user); setIsLoggedIn(true); setIsAdmin(false); setActiveTab('Home'); }
    else { alert("Galat details!"); }
  };

  const handleAdminLogin = (e) => {
    e.preventDefault();
    if (e.target.adminId.value === "admin" && e.target.password.value === "admin123") {
      setCurrentUser({ name: "System Admin", role: "admin" });
      setIsLoggedIn(true); setIsAdmin(true); setActiveTab('Admin Panel');
    } else { alert("Admin Access Denied!"); }
  };

  const startQuiz = (sub) => {
    setSelectedSubject(sub);
    setActiveQuestions(questionBank[sub] || questionBank["Default"]);
    setQuizStarted(true);
    setCurrentQuestion(0);
    setScore(0);
    setShowResult(false);
    setUserAnswers({});
    setTimeLeft(900); // Reset to 15 mins
    setAiResponse("");
  };

  const finishQuiz = () => {
    let finalScore = 0;
    activeQuestions.forEach((q, idx) => {
      if (userAnswers[idx] === q.correct) finalScore++;
    });
    setScore(finalScore);
    setShowResult(true);
  };

  const handleAddQuestion = (e) => {
    e.preventDefault();
    const updatedBank = { ...questionBank };
    if (!updatedBank[newQuestion.subject]) updatedBank[newQuestion.subject] = [];
    updatedBank[newQuestion.subject].push({ id: Date.now(), ...newQuestion, correct: parseInt(newQuestion.correct) });
    setQuestionBank(updatedBank);
    alert("Sawal add ho gaya!");
    setNewQuestion({ subject: 'Jharkhand GK', question: '', options: ['', '', '', ''], correct: 0 });
  };

  const askAIDoubt = async (e) => {
    if (e) e.preventDefault();
    if (!userQuery.trim()) return;
    const newChat = [...aiChat, { role: 'user', text: userQuery }];
    setAiChat(newChat);
    const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent?key=${apiKey}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ contents: [{ parts: [{ text: userQuery }] }] })
    }).then(r => r.json());
    setAiChat([...newChat, { role: 'ai', text: res.candidates[0].content.parts[0].text }]);
    setUserQuery("");
  };

  // --- UI Components ---
  const Branding = () => (
    <div className="flex items-center space-x-3">
      <div className="w-10 h-10 bg-green-600 rounded-xl flex items-center justify-center text-white shadow-lg"><Trophy size={22} /></div>
      <div className="text-left"><p className="text-lg font-black text-gray-800 leading-none">Jharkhand</p><p className="text-[10px] font-bold text-green-600 tracking-widest uppercase">Exam Master</p></div>
    </div>
  );

  if (!isLoggedIn) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center p-6 font-sans">
        <div className="max-w-md w-full bg-white rounded-[2.5rem] shadow-2xl overflow-hidden border border-gray-100">
          <div className="p-10 text-center">
            <Branding />
            <h2 className="text-xl font-bold text-gray-800 mt-8 mb-2">{authMode === 'signup' ? 'Account Banayein' : authMode === 'adminLogin' ? 'Admin Access' : 'Aspirant Login'}</h2>
            {authMode === 'signup' ? (
              <form onSubmit={handleSignUp} className="space-y-4">
                <input name="name" type="text" placeholder="Full Name" className="w-full p-4 bg-gray-50 border rounded-2xl outline-none" required />
                <input name="phone" type="tel" placeholder="Mobile Number" className="w-full p-4 bg-gray-50 border rounded-2xl outline-none" required />
                <input name="password" type="password" placeholder="Password" className="w-full p-4 bg-gray-50 border rounded-2xl outline-none" required />
                <button type="submit" className="w-full bg-green-600 text-white font-bold py-4 rounded-2xl shadow-xl">Register</button>
              </form>
            ) : authMode === 'adminLogin' ? (
              <form onSubmit={handleAdminLogin} className="space-y-4">
                <input name="adminId" type="text" placeholder="Admin ID" className="w-full p-4 bg-gray-50 border rounded-2xl outline-none" required />
                <input name="password" type="password" placeholder="Secret Key" className="w-full p-4 bg-gray-50 border rounded-2xl outline-none" required />
                <button type="submit" className="w-full bg-gray-800 text-white font-bold py-4 rounded-2xl shadow-xl">Enter Admin</button>
              </form>
            ) : (
              <form onSubmit={handleLogin} className="space-y-4">
                <input name="phone" type="tel" placeholder="Mobile Number" className="w-full p-4 bg-gray-50 border rounded-2xl outline-none" required />
                <input name="password" type="password" placeholder="Password" className="w-full p-4 bg-gray-50 border rounded-2xl outline-none" required />
                <button type="submit" className="w-full bg-green-600 text-white font-bold py-4 rounded-2xl shadow-xl">Sign In</button>
              </form>
            )}
            <div className="mt-8 flex flex-col gap-3 text-sm font-bold">
              {authMode === 'login' ? <><button onClick={() => setAuthMode('signup')} className="text-green-600">New Account?</button><button onClick={() => setAuthMode('adminLogin')} className="text-gray-300 text-xs">Admin Panel</button></> : <button onClick={() => setAuthMode('login')} className="text-green-600">Back to Login</button>}
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-screen bg-gray-50 font-sans overflow-hidden">
      {/* Sidebar */}
      <div className="w-64 bg-white border-r border-gray-100 hidden md:flex flex-col shrink-0">
        <div className="p-8"><Branding /></div>
        <nav className="flex-1 px-4 space-y-1">
          {[
            { name: 'Home', icon: Home, show: true },
            { name: 'AI Assistant', icon: Sparkles, extra: '✨', show: true },
            { name: 'Leaderboard', icon: Trophy, show: true },
            { name: 'Admin Panel', icon: Settings, show: isAdmin },
          ].filter(i => i.show).map((item) => (
            <button key={item.name} onClick={() => { setActiveTab(item.name); setQuizStarted(false); }} className={`w-full flex items-center space-x-3 px-4 py-3 rounded-xl transition-all ${activeTab === item.name ? 'bg-green-50 text-green-700 font-bold' : 'text-gray-400 hover:bg-gray-50'}`}>
              <item.icon size={18} className={item.extra ? 'text-purple-500' : ''} />
              <span className="text-sm">{item.extra ? `${item.extra} ${item.name}` : item.name}</span>
            </button>
          ))}
        </nav>
        <div className="p-6 border-t">
          <div className="flex items-center space-x-3 mb-4">
             <div className="w-10 h-10 rounded-full bg-green-100 flex items-center justify-center text-green-600 font-bold">{currentUser?.name?.[0]}</div>
             <div className="overflow-hidden"><p className="text-sm font-bold truncate">{currentUser?.name}</p><p className="text-[10px] font-black text-gray-400 uppercase">{isAdmin ? 'Admin' : 'Student'}</p></div>
          </div>
          <button onClick={() => setIsLoggedIn(false)} className="w-full flex items-center space-x-3 px-4 py-2 text-red-500 hover:bg-red-50 rounded-xl font-bold text-sm transition-colors"><LogOut size={16} /> <span>Logout</span></button>
        </div>
      </div>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col overflow-hidden">
        <header className="h-16 bg-white border-b flex items-center justify-between px-8 shrink-0">
          <div className="relative w-80 hidden lg:block"><Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={16} /><input type="text" placeholder="Search JSSC PYQs..." className="w-full bg-gray-50 border-none rounded-full py-2 pl-10 pr-4 text-xs outline-none" /></div>
          <div className="flex items-center space-x-4">
             <div className="text-right hidden sm:block"><p className="text-sm font-bold">Johar, {currentUser?.name?.split(' ')[0]}!</p><p className="text-[10px] text-green-600 font-black uppercase">Online</p></div>
             <div className="w-10 h-10 rounded-full border-2 border-green-50 overflow-hidden"><img src={`https://api.dicebear.com/7.x/avataaars/svg?seed=${currentUser?.name}`} alt="user" /></div>
          </div>
        </header>

        <main className="flex-1 overflow-y-auto p-8 bg-gray-50/30">
          {quizStarted ? (
            <div className="w-full max-w-2xl bg-white rounded-[2.5rem] shadow-xl mx-auto overflow-hidden font-sans border border-gray-100">
               {/* Timer Banner */}
               <div className={`p-4 flex items-center justify-between text-white transition-colors duration-500 ${timeLeft < 120 ? 'bg-red-600 animate-pulse' : 'bg-green-600'}`}>
                  <div className="flex items-center gap-2 px-3 py-1 bg-white/20 rounded-full">
                    <Timer size={16} />
                    <span className="font-black tracking-widest">{formatTime(timeLeft)}</span>
                  </div>
                  <span className="text-xs font-bold uppercase tracking-widest">{timeLeft < 120 ? 'Samay Samapt Hone Wala Hai!' : 'Test Prarambh Hai'}</span>
               </div>
               
               {/* Timer Progress Bar */}
               <div className="h-1.5 w-full bg-gray-100">
                  <div className={`h-full transition-all duration-1000 ${timeLeft < 120 ? 'bg-red-400' : 'bg-green-400'}`} style={{width: `${(timeLeft/900)*100}%`}}></div>
               </div>

               <div className="p-10">
                {showResult ? (
                  <div className="text-center">
                      <div className="w-20 h-20 bg-green-100 text-green-600 rounded-full flex items-center justify-center mx-auto mb-6"><Award size={40}/></div>
                      <h2 className="text-3xl font-black text-gray-800">Parinaam: {score}/{activeQuestions.length}</h2>
                      <p className="text-gray-500 mt-2">Aapne accha prayas kiya hai.</p>
                      <button onClick={() => {setQuizStarted(false); setActiveTab('Home');}} className="mt-10 w-full py-4 bg-green-600 text-white font-bold rounded-2xl shadow-xl">Go to Dashboard</button>
                  </div>
                ) : (
                  <div className="space-y-6">
                      <div className="flex justify-between items-center"><span className="text-xs font-black text-green-600 uppercase tracking-widest">Question {currentQuestion + 1}</span></div>
                      <h3 className="text-xl font-bold text-gray-800 leading-relaxed">{activeQuestions[currentQuestion]?.question}</h3>
                      <div className="space-y-3">
                        {activeQuestions[currentQuestion]?.options.map((opt, i) => (
                          <button key={i} onClick={() => setUserAnswers({...userAnswers, [currentQuestion]: i})} className={`w-full p-5 text-left rounded-2xl border-2 transition-all ${userAnswers[currentQuestion] === i ? 'border-green-600 bg-green-50' : 'border-gray-50 hover:border-green-200'}`}>
                            <span className="font-bold">{String.fromCharCode(65+i)}. {opt}</span>
                          </button>
                        ))}
                      </div>
                      <div className="flex gap-4 mt-8">
                        <button disabled={currentQuestion === 0} onClick={() => setCurrentQuestion(prev => prev - 1)} className={`flex-1 py-4 font-bold border rounded-2xl ${currentQuestion === 0 ? 'text-gray-200 border-gray-50' : 'text-gray-500'}`}>Previous</button>
                        <button 
                          onClick={() => {
                            if (currentQuestion < activeQuestions.length - 1) setCurrentQuestion(prev => prev + 1);
                            else finishQuiz();
                          }}
                          className="flex-[2] py-4 bg-green-600 text-white font-bold rounded-2xl shadow-xl"
                        >
                          {currentQuestion === activeQuestions.length - 1 ? 'Finish' : 'Next'}
                        </button>
                      </div>
                  </div>
                )}
               </div>
            </div>
          ) : (
            <>
              {activeTab === 'Home' && (
                <div className="space-y-8 animate-in fade-in duration-700">
                   <div className="bg-gradient-to-br from-green-700 to-green-500 rounded-[2.5rem] p-10 text-white relative shadow-2xl overflow-hidden">
                    <div className="relative z-10 max-w-md">
                      <h1 className="text-3xl font-black tracking-tight">Johar, {currentUser?.name}! 🏹</h1>
                      <p className="mt-3 opacity-90 text-lg">Question Bank update kar diya gaya hai. Subject wise taiyari karein.</p>
                      <button onClick={() => startQuiz('Jharkhand GK')} className="mt-8 px-8 py-3 bg-white text-green-700 font-bold rounded-xl shadow-lg hover:scale-105 transition-all">Start 15-Min Mock</button>
                    </div>
                    <div className="absolute right-[-40px] bottom-[-40px] opacity-10 rotate-12"><Trophy size={300} /></div>
                  </div>
                  <div>
                    <h2 className="text-xl font-bold text-gray-800 mb-6 flex items-center gap-2"><BookOpen size={20} className="text-green-600"/> Subject Wise Quizzes</h2>
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
                      {Object.keys(questionBank).filter(k => k !== 'Default').map((subject, idx) => (
                        <div key={idx} onClick={() => startQuiz(subject)} className="bg-white p-6 rounded-3xl border border-gray-50 hover:border-green-300 shadow-sm cursor-pointer group transition-all hover:translate-y-[-4px]">
                          <div className="w-12 h-12 rounded-2xl bg-green-50 text-green-600 flex items-center justify-center text-xl mb-4 group-hover:bg-green-600 group-hover:text-white transition-all font-black">{subject[0]}</div>
                          <h4 className="font-bold text-gray-800 text-sm">{subject}</h4>
                          <p className="text-[10px] text-gray-400 font-bold mt-1 uppercase tracking-widest">{questionBank[subject].length} Questions</p>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}
              {/* Remaining tabs (AI Assistant, Admin, Leaderboard) truncated for brevity, same as last version */}
              {activeTab === 'AI Assistant' && (
                <div className="max-w-4xl mx-auto flex flex-col h-[calc(100vh-160px)]">
                  <div className="bg-gradient-to-r from-purple-600 to-green-600 p-8 rounded-[2rem] text-white shadow-xl mb-6"><h2 className="text-2xl font-black">✨ AI Doubt Solver</h2><p className="opacity-80 mt-1">Jharkhand exams ke doubts puchiye.</p></div>
                  <div className="flex-1 bg-white rounded-[2rem] shadow-sm border border-gray-100 flex flex-col overflow-hidden">
                    <div className="flex-1 overflow-y-auto p-6 space-y-4">{aiChat.map((msg, idx) => (<div key={idx} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}><div className={`max-w-[80%] p-4 rounded-2xl ${msg.role === 'user' ? 'bg-green-600 text-white rounded-tr-none' : 'bg-gray-100 text-gray-800 rounded-tl-none shadow-sm'}`}><p className="text-sm font-medium leading-relaxed">{msg.text}</p></div></div>))}</div>
                    <form onSubmit={askAIDoubt} className="p-4 bg-gray-50 border-t border-gray-100 flex gap-2"><input value={userQuery} onChange={(e) => setUserQuery(e.target.value)} type="text" placeholder="Apna doubt puchiye..." className="flex-1 bg-white border border-gray-200 rounded-xl px-4 py-3 outline-none focus:ring-2 ring-green-500 text-sm" /><button type="submit" className="bg-green-600 text-white p-3 rounded-xl shadow-lg"><Send size={20}/></button></form>
                  </div>
                </div>
              )}
              {activeTab === 'Admin Panel' && (
                <div className="max-w-3xl mx-auto space-y-8 animate-in zoom-in-95">
                  <div className="bg-gray-800 text-white p-8 rounded-[2rem] shadow-xl flex justify-between items-center"><div><h2 className="text-2xl font-black">Admin: Manage Questions</h2><p className="opacity-70 mt-1">Naye sawal add karein.</p></div><Settings size={40} className="opacity-20" /></div>
                  <form onSubmit={handleAddQuestion} className="bg-white p-8 rounded-[2rem] shadow-sm border space-y-6">
                    <div><label className="text-xs font-black uppercase text-gray-400 block mb-2">Subject</label><select value={newQuestion.subject} onChange={(e) => setNewQuestion({...newQuestion, subject: e.target.value})} className="w-full p-4 bg-gray-50 border rounded-2xl"><option>Jharkhand GK</option><option>Khortha Language</option><option>Nagpuri Language</option><option>Hindi Language</option></select></div>
                    <div><label className="text-xs font-black uppercase text-gray-400 block mb-2">Question</label><textarea value={newQuestion.question} onChange={(e) => setNewQuestion({...newQuestion, question: e.target.value})} className="w-full p-4 bg-gray-50 border rounded-2xl h-24" required /></div>
                    <button type="submit" className="w-full bg-green-600 text-white font-black py-4 rounded-2xl shadow-xl flex items-center justify-center gap-2"><PlusCircle size={20} /> Add to Database</button>
                  </form>
                </div>
              )}
            </>
          )}
        </main>
      </div>
    </div>
  );
};

export default App;