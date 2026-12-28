import { useCallback, useEffect, useMemo, useRef, useState, type KeyboardEvent } from "react";
import {
  AlertCircle,
  Archive,
  ArrowDownToLine,
  BookOpen,
  Check,
  CheckCheck,
  ChevronDown,
  Clipboard,
  LoaderCircle,
  MessageCircle,
  Plus,
  Search,
  Send,
  Sparkles,
  WandSparkles,
  X,
  Zap,
  PencilLine,
} from "lucide-react";
import { getMyEnrollments, type Enrollment } from "../services/enrollment.service";
import ChatAnswer from "../components/ChatAnswer";
import PracticeQuiz from "../components/PracticeQuiz";
import {
  archiveAIConversation,
  createAIConversation,
  explainAITopic,
  generateAIQuestions,
  generateAISummary,
  getAIConversation,
  getAIConversations,
  sendAIConversationMessage,
  type AIConversation,
  type AIConversationListItem,
  type AIQuestion,
} from "../services/ai";

type AssistantTab = "chat" | "explain" | "practice" | "summary";

const readableError = (error: unknown) => {
  const response = error as { response?: { data?: { message?: string } } };
  return response.response?.data?.message || "The request could not be completed. Please try again.";
};

function messageTime(value: string) {
  return new Date(value).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
}

function historyTime(value: string) {
  const timestamp = new Date(value).getTime();
  const elapsed = Math.max(0, Date.now() - timestamp);
  if (elapsed < 60 * 60 * 1000) return "Active recently";
  if (elapsed < 24 * 60 * 60 * 1000) return `${Math.floor(elapsed / (60 * 60 * 1000))} hours ago`;
  if (elapsed < 48 * 60 * 60 * 1000) return "Yesterday";
  return new Date(value).toLocaleDateString([], { month: "short", day: "numeric" });
}

function ContentMessage({ content }: { content: string }) {
  const parts = content.split(/```([\s\S]*?)```/g);
  return <div className="space-y-2 text-sm leading-6">
    {parts.map((part, index) => index % 2 === 1
      ? <pre key={index} className="overflow-x-auto rounded-xl bg-slate-900 p-3 text-xs leading-5 text-slate-100"><code>{part.replace(/^\w+\n/, "")}</code></pre>
      : part.trim() && <p key={index} className="whitespace-pre-wrap">{part.trim()}</p>)}
  </div>;
}

function StudyResult({ title, content }: { title: string; content: string }) {
  return (
    <article aria-label={title} className="mt-6 rounded-2xl border border-indigo-100 bg-white p-4 shadow-sm sm:p-6">
      <h3 className="mb-4 flex items-center gap-2 border-b border-slate-100 pb-3 text-lg font-bold text-indigo-950">
        <Sparkles size={19} className="text-indigo-600" aria-hidden="true" /> {title}
      </h3>
      <ChatAnswer content={content} explanation />
    </article>
  );
}

export default function AIAssistant() {
  const [tab, setTab] = useState<AssistantTab>("chat");
  const [courses, setCourses] = useState<Enrollment[]>([]);
  const [conversations, setConversations] = useState<AIConversationListItem[]>([]);
  const [activeConversation, setActiveConversation] = useState<AIConversation | null>(null);
  const [loading, setLoading] = useState(true);
  const [conversationLoading, setConversationLoading] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const [draft, setDraft] = useState("");
  const [selectedCourse, setSelectedCourse] = useState("");
  const [showCoursePicker, setShowCoursePicker] = useState(false);
  const [historySearch, setHistorySearch] = useState("");
  const [topic, setTopic] = useState("");
  const [referenceContent, setReferenceContent] = useState("");
  const [explanation, setExplanation] = useState("");
  const [generatingExplanation, setGeneratingExplanation] = useState(false);
  const [practiceTopic, setPracticeTopic] = useState("");
  const [localQuestions, setLocalQuestions] = useState(false);
  const [difficulty, setDifficulty] = useState<"easy" | "medium" | "hard">("medium");
  const [questionCount, setQuestionCount] = useState(5);
  const [practiceQuestions, setPracticeQuestions] = useState<AIQuestion[]>([]);
  const [practiceAnswers, setPracticeAnswers] = useState<Record<number, number>>({});
  const [generatingQuestions, setGeneratingQuestions] = useState(false);
  const [summaryContent, setSummaryContent] = useState("");
  const [summary, setSummary] = useState("");
  const [summarizing, setSummarizing] = useState(false);
  const [copiedId, setCopiedId] = useState("");
  const bottomRef = useRef<HTMLDivElement>(null);
  const transcriptRef = useRef<HTMLDivElement>(null);

  const loadWorkspace = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [enrollmentData, conversationData] = await Promise.all([getMyEnrollments(), getAIConversations()]);
      const eligibleCourses = enrollmentData.filter((enrollment) => ["active", "completed"].includes(enrollment.status) && Boolean(enrollment.course?._id));
      setCourses(eligibleCourses);
      setSelectedCourse((current) => current || eligibleCourses[0]?.course._id || "");
      setConversations(conversationData.conversations);
      const latestConversation = conversationData.conversations[0];
      if (latestConversation) {
        const conversation = await getAIConversation(latestConversation._id);
        setActiveConversation(conversation);
        const courseId = typeof conversation.course === "object" ? conversation.course?._id : conversation.course;
        if (courseId) setSelectedCourse(courseId);
      }
    } catch (reason) {
      setError(readableError(reason));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const request = window.setTimeout(() => void loadWorkspace(), 0);
    return () => window.clearTimeout(request);
  }, [loadWorkspace]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [activeConversation?.messages.length, sending]);

  const filteredConversations = useMemo(() => {
    const query = historySearch.trim().toLowerCase();
    return conversations.filter((conversation) => {
      const courseTitle = typeof conversation.course === "object" ? conversation.course?.title || "" : "";
      return !query || `${conversation.title} ${courseTitle}`.toLowerCase().includes(query);
    });
  }, [conversations, historySearch]);

  const activeCourseTitle = courses.find((item) => item.course._id === selectedCourse)?.course.title || "Choose an enrolled course";
  const conversationCourseTitle = activeConversation?.course && typeof activeConversation.course === "object"
    ? activeConversation.course.title
    : activeConversation?.course ? courses.find((item) => item.course._id === activeConversation.course)?.course.title : activeCourseTitle;

  const openConversation = async (id: string) => {
    setTab("chat");
    setConversationLoading(true);
    setError("");
    try {
      const conversation = await getAIConversation(id);
      setActiveConversation(conversation);
      const courseId = typeof conversation.course === "object" ? conversation.course?._id : conversation.course;
      if (courseId) setSelectedCourse(courseId);
    } catch (reason) {
      setError(readableError(reason));
    } finally {
      setConversationLoading(false);
    }
  };

  const startConversation = async () => {
    if (!selectedCourse) {
      setError("Enroll in a course before starting a course-material conversation.");
      setShowCoursePicker(false);
      return;
    }
    setConversationLoading(true);
    setError("");
    try {
      const conversation = await createAIConversation({ courseId: selectedCourse, title: "Course learning assistant" });
      setActiveConversation(conversation);
      setConversations((items) => [conversation, ...items.filter((item) => item._id !== conversation._id)]);
      setTab("chat");
      setDraft("");
      setShowCoursePicker(false);
    } catch (reason) {
      setError(readableError(reason));
    } finally {
      setConversationLoading(false);
    }
  };

  const archiveConversation = async (conversation: AIConversationListItem) => {
    if (!window.confirm(`Archive “${conversation.title}”?`)) return;
    setError("");
    try {
      await archiveAIConversation(conversation._id);
      setConversations((items) => items.filter((item) => item._id !== conversation._id));
      if (activeConversation?._id === conversation._id) setActiveConversation(null);
    } catch (reason) {
      setError(readableError(reason));
    }
  };

  const sendMessage = async (messageText = draft) => {
    const question = messageText.trim();
    if (!question || sending) return;
    if (!activeConversation) {
      setError("Start or open a course conversation first.");
      setShowCoursePicker(true);
      return;
    }
    if (!activeConversation.course) {
      setError("This conversation is not linked to a course. Start a new course conversation to ask about learning material.");
      return;
    }
    setSending(true);
    setError("");
    try {
      const response = await sendAIConversationMessage(activeConversation._id, question);
      const now = new Date().toISOString();
      setActiveConversation((current) => current ? {
        ...current,
        updatedAt: now,
        messages: [
          ...current.messages,
          { _id: `${now}-user`, role: "user", content: response.question, createdAt: now },
          { _id: `${now}-assistant`, role: "assistant", content: response.answer, material: response.material, createdAt: now },
        ],
      } : current);
      setConversations((items) => items.map((item) => item._id === response.conversationId ? { ...item, updatedAt: now } : item).sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)));
      setDraft("");
    } catch (reason) {
      setError(readableError(reason));
    } finally {
      setSending(false);
    }
  };

  const onComposerKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      void sendMessage();
    }
  };

  const explain = async () => {
    setGeneratingExplanation(true);
    setError("");
    setExplanation("");
    try {
      const result = await explainAITopic(topic.trim(), referenceContent.trim());
      setExplanation(result.explanation);
    } catch (reason) {
      setError(readableError(reason));
    } finally {
      setGeneratingExplanation(false);
    }
  };

  const generateQuestions = async () => {
    setGeneratingQuestions(true);
    setError("");
    setPracticeQuestions([]);
    setPracticeAnswers({});
    setLocalQuestions(false);
    try {
      const result = await generateAIQuestions({ topic: practiceTopic.trim(), difficulty, numberOfQuestions: questionCount });
      setPracticeQuestions(result.questions);
      setLocalQuestions(result.source === "local");
    } catch (reason) {
      setError(readableError(reason));
    } finally {
      setGeneratingQuestions(false);
    }
  };

  const generateSummary = async () => {
    if (!summaryContent.trim()) {
      setError("Enter lesson notes or a topic to summarize.");
      return;
    }
    setSummarizing(true);
    setError("");
    setSummary("");
    try {
      const result = await generateAISummary(summaryContent.trim(), selectedCourse ? activeCourseTitle : undefined);
      setSummary(result.summary);
    } catch (reason) {
      setError(readableError(reason));
    } finally {
      setSummarizing(false);
    }
  };

  const exportTranscript = async () => {
    if (!activeConversation?.messages.length) return;
    try {
      const { createChatPdf } = await import("../services/chatPdf");
      const name = activeConversation.title.toLowerCase().replace(/[^a-z0-9]+/g, "-").slice(0, 80);
      createChatPdf(activeConversation, conversationCourseTitle).save(`${name || "conversation"}.pdf`);
    } catch {
      setError("Could not create the chat PDF. Please try again.");
    }
  };

  const copyResponse = async (messageId: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(messageId);
      window.setTimeout(() => setCopiedId(""), 1600);
    } catch {
      setError("Clipboard access is unavailable in this browser.");
    }
  };

  const addToNotes = (text: string) => {
    try {
      const key = "learnsphere-lesson-notes";
      const notes = JSON.parse(localStorage.getItem(key) || "{}") as Record<string, string>;
      const noteKey = `assistant-${selectedCourse || "general"}`;
      localStorage.setItem(key, JSON.stringify({ ...notes, [noteKey]: `${notes[noteKey] ? `${notes[noteKey]}\n\n` : ""}${text}` }));
      setError("Response added to your saved study notes.");
    } catch {
      setError("Could not save this response to your study notes.");
    }
  };

  const clearChat = () => {
    setActiveConversation(null);
    setDraft("");
    setShowCoursePicker(true);
  };

  const tools: Array<{ id: AssistantTab; title: string; description: string; Icon: typeof BookOpen }> = [
    { id: "chat", title: "Course Assistant", description: "Answers grounded in course materials", Icon: MessageCircle },
    { id: "explain", title: "Explain a topic", description: "Explore a concept with context", Icon: Search },
    { id: "practice", title: "Practice question generator", description: "Create questions for revision", Icon: PencilLine },
    { id: "summary", title: "Summarize lesson", description: "Turn lesson text into key points", Icon: Zap },
  ];

  return (
    <div className="mx-auto flex min-h-[calc(100vh-8rem)] max-w-7xl flex-col gap-3 p-0 lg:h-full lg:min-h-0 lg:overflow-hidden">
      <header className="flex flex-col justify-between gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-3 shadow-sm sm:flex-row sm:items-center sm:px-5">
        <div className="min-w-0">
          <p className="inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-indigo-50 to-cyan-50 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide text-indigo-700"><Sparkles size={12}/>AI-powered learning</p>
          <h1 className="mt-1 text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">AI Learning Assistant</h1>
          <p className="mt-0.5 max-w-3xl text-xs leading-5 text-slate-500">Ask questions about your enrolled course material, explore topics, generate study guides, or practice with smart quiz questions.</p>
        </div>
        <label className="flex shrink-0 items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-600 sm:min-w-60">
          <BookOpen size={15} className="shrink-0 text-indigo-600"/>
          <span className="whitespace-nowrap font-semibold">Active Course:</span>
          <select aria-label="Active course" value={selectedCourse} onChange={(event) => setSelectedCourse(event.target.value)} className="min-w-0 flex-1 bg-transparent font-medium text-slate-800 outline-none">
            {courses.length ? courses.map((enrollment) => <option key={enrollment.course._id} value={enrollment.course._id}>{enrollment.course.title}</option>) : <option value="">No enrolled courses</option>}
          </select>
          <ChevronDown size={14} className="shrink-0 text-slate-400"/>
        </label>
      </header>

      {error && <div role="alert" className="flex shrink-0 items-start justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2.5 text-xs text-amber-900"><div className="flex gap-2"><AlertCircle size={16} className="mt-0.5 shrink-0"/>{error}</div><button type="button" onClick={() => setError("")} aria-label="Dismiss notification"><X size={15}/></button></div>}

      <div className="grid shrink-0 grid-cols-1 gap-2 rounded-2xl border border-slate-200 bg-white p-2 shadow-sm sm:grid-cols-2 xl:grid-cols-4" role="tablist" aria-label="AI assistant tools">
        {tools.map(({ id, title, description, Icon }) => <button key={id} type="button" role="tab" aria-selected={tab === id} onClick={() => { setError(""); if (id === "practice" && !practiceTopic && selectedCourse) setPracticeTopic(activeCourseTitle.slice(0, 200)); setTab(id); }} className={`flex min-w-0 items-center gap-2.5 rounded-xl px-3 py-2.5 text-left transition ${tab === id ? "bg-indigo-600 text-white shadow-sm" : "text-slate-700 hover:bg-slate-50"}`}><span className={`grid h-8 w-8 shrink-0 place-items-center rounded-lg ${tab === id ? "bg-white/15" : "bg-indigo-50 text-indigo-600"}`}><Icon size={16}/></span><span className="min-w-0"><span className="block truncate text-xs font-bold">{title}</span><span className={`mt-0.5 block truncate text-[10px] ${tab === id ? "text-indigo-100" : "text-slate-500"}`}>{description}</span></span></button>)}
      </div>

      <div className="grid min-h-[620px] flex-1 grid-cols-1 gap-3 lg:min-h-0 lg:grid-cols-12">
        <aside className="flex min-h-72 flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm lg:col-span-3 lg:min-h-0">
          <div className="flex shrink-0 items-center justify-between border-b border-slate-100 px-3.5 py-3"><h2 className="text-sm font-bold text-slate-900">Conversations</h2><button type="button" onClick={() => setShowCoursePicker((show) => !show)} className="inline-flex items-center gap-1 rounded-lg bg-indigo-600 px-2.5 py-1.5 text-[11px] font-semibold text-white hover:bg-indigo-700"><Plus size={14}/>New Chat</button></div>
          {showCoursePicker && <div className="shrink-0 border-b border-indigo-100 bg-indigo-50/60 p-3"><label className="mb-1.5 block text-[11px] font-semibold text-slate-700" htmlFor="assistant-course">Use course material</label><select id="assistant-course" value={selectedCourse} onChange={(event) => setSelectedCourse(event.target.value)} className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs"><option value="">Choose an enrolled course</option>{courses.map((enrollment) => <option key={enrollment.course._id} value={enrollment.course._id}>{enrollment.course.title}</option>)}</select><button type="button" onClick={() => void startConversation()} disabled={conversationLoading || !selectedCourse} className="mt-2 w-full rounded-lg bg-indigo-600 px-3 py-2 text-xs font-semibold text-white disabled:opacity-50">{conversationLoading ? "Starting…" : "Start conversation"}</button></div>}
          <label className="relative m-3 mb-1 shrink-0"><Search size={14} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400"/><input value={historySearch} onChange={(event) => setHistorySearch(event.target.value)} placeholder="Search for history..." className="h-9 w-full rounded-lg border border-slate-200 pl-8 pr-3 text-xs outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-50"/></label>
          {loading ? <div className="flex flex-1 items-center justify-center text-slate-500"><LoaderCircle size={18} className="animate-spin"/></div> : filteredConversations.length === 0 ? <div className="flex flex-1 items-center justify-center p-4 text-center text-xs leading-5 text-slate-500">{conversations.length ? "No conversations match your search." : "No conversations yet. Start one with an enrolled course."}</div> : <div className="min-h-0 flex-1 space-y-1 overflow-y-auto overscroll-contain p-2">{filteredConversations.map((conversation) => { const courseTitle = typeof conversation.course === "object" ? conversation.course?.title : courses.find((item) => item.course._id === conversation.course)?.course.title || "Course conversation"; const active = activeConversation?._id === conversation._id; return <div key={conversation._id} className={`group flex items-start gap-1.5 rounded-lg border-l-[3px] p-2.5 ${active ? "border-indigo-600 bg-indigo-50" : "border-transparent hover:bg-slate-50"}`}><button type="button" onClick={() => void openConversation(conversation._id)} className="min-w-0 flex-1 text-left"><span className={`block truncate text-xs font-semibold ${active ? "text-indigo-800" : "text-slate-800"}`}>{conversation.title}</span><span className="mt-1 block truncate text-[10px] text-slate-500">{courseTitle || "Course conversation"} · {active ? "Active now" : historyTime(conversation.updatedAt)}</span></button><button type="button" onClick={() => void archiveConversation(conversation)} title="Archive conversation" aria-label={`Archive ${conversation.title}`} className="rounded-md p-1.5 text-slate-400 opacity-70 hover:bg-rose-50 hover:text-rose-600"><Archive size={13}/></button></div>; })}</div>}
          <div className="flex shrink-0 items-center gap-2 border-t border-slate-100 px-3 py-2.5 text-[10px] font-medium text-slate-500"><BookOpen size={13} className="text-cyan-600"/>Grounded in: {courses.length} active courses</div>
        </aside>

        <section className="flex min-h-[560px] min-w-0 flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm lg:col-span-9 lg:min-h-0">
          {tab === "chat" ? <>
            <header className="flex shrink-0 flex-col justify-between gap-2 border-b border-slate-100 px-3.5 py-3 sm:flex-row sm:items-center sm:px-4"><div className="min-w-0"><h2 className="truncate text-sm font-bold text-slate-900">Course Learning Assistant</h2><p className="mt-0.5 truncate text-[10px] text-slate-500">Grounded in {conversationCourseTitle || activeCourseTitle}</p></div><div className="flex flex-wrap items-center gap-1.5"><button type="button" onClick={exportTranscript} disabled={!activeConversation?.messages.length} className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2 py-1.5 text-[10px] font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-40"><ArrowDownToLine size={12}/>Export</button><button type="button" onClick={clearChat} disabled={!activeConversation} className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2 py-1.5 text-[10px] font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-40"><X size={12}/>Clear Chat</button><span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-1.5 text-[9px] font-bold text-emerald-700"><CheckCheck size={12}/>{activeConversation?.course ? "Grounded · Verified" : "Course grounding"}</span></div></header>
            <div ref={transcriptRef} className="min-h-0 flex-1 space-y-3 overflow-y-auto overscroll-contain bg-slate-50/60 p-3 sm:p-4" aria-live="polite">
              {conversationLoading ? <div className="flex h-full items-center justify-center text-indigo-600"><LoaderCircle size={22} className="animate-spin"/></div> : !activeConversation ? <div className="mx-auto flex min-h-72 max-w-md flex-col items-center justify-center text-center"><span className="grid h-12 w-12 place-items-center rounded-2xl bg-gradient-to-br from-indigo-100 to-cyan-50 text-indigo-600"><Sparkles size={23}/></span><h3 className="mt-3 text-base font-bold text-slate-900">Learn with your course material</h3><p className="mt-1.5 text-xs leading-5 text-slate-600">Start a conversation with an enrolled course. The assistant will use its published learning materials.</p>{courses.length === 0 && <p className="mt-3 text-xs text-amber-700">You need an active or completed course enrollment to start a conversation.</p>}</div> : activeConversation.messages.length === 0 ? <div className="flex min-h-60 flex-col items-center justify-center text-center"><MessageCircle size={26} className="text-indigo-500"/><p className="mt-2 text-sm font-semibold text-slate-800">Ask your first question</p><p className="mt-1 text-xs text-slate-500">Answers are grounded in the course material.</p></div> : activeConversation.messages.map((message) => <article key={message._id} className={`flex items-end gap-2 ${message.role === "user" ? "justify-end" : "justify-start"}`}>{message.role === "assistant" && <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-gradient-to-br from-indigo-600 to-cyan-500 text-white shadow-sm"><Sparkles size={14}/></span>}<div className={`max-w-[92%] rounded-2xl px-3.5 py-2.5 sm:max-w-[84%] ${message.role === "user" ? "rounded-br-md bg-indigo-100 text-slate-800" : "rounded-bl-md border border-slate-200 bg-white text-slate-800 shadow-sm"}`}>{message.role === "assistant" ? <ChatAnswer content={message.content}/> : <ContentMessage content={message.content}/>}{message.role === "assistant" && message.material && typeof message.material === "object" && <p className="mt-2 border-t border-slate-100 pt-2 text-[10px] text-slate-500">Source: {message.material.title}</p>}<time className="mt-1.5 block text-right text-[9px] text-slate-400">{messageTime(message.createdAt)}</time>{message.role === "assistant" && <div className="mt-2 flex flex-wrap gap-1.5 border-t border-slate-100 pt-2"><button type="button" onClick={() => void copyResponse(message._id, message.content)} className="inline-flex items-center gap-1 rounded-md border border-slate-200 px-2 py-1 text-[9px] font-semibold text-slate-600 hover:bg-slate-50">{copiedId === message._id ? <Check size={11}/> : <Clipboard size={11}/>} {copiedId === message._id ? "Copied" : "Copy response"}</button><button type="button" onClick={() => { setTopic("Explain this response step by step"); setReferenceContent(message.content); setTab("explain"); }} className="rounded-md border border-slate-200 px-2 py-1 text-[9px] font-semibold text-slate-600 hover:bg-slate-50">Explain line by line</button><button type="button" onClick={() => addToNotes(message.content)} className="rounded-md border border-slate-200 px-2 py-1 text-[9px] font-semibold text-slate-600 hover:bg-slate-50">Add to study notes</button><button type="button" onClick={() => { setPracticeTopic((conversationCourseTitle || "").slice(0, 200)); setTab("practice"); }} className="rounded-md border border-slate-200 px-2 py-1 text-[9px] font-semibold text-slate-600 hover:bg-slate-50">Generate practice quiz</button></div>}</div>{message.role === "user" && <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-indigo-600 text-[9px] font-bold text-white">You</span>}</article>)}
              {sending && <div className="flex items-end gap-2"><span className="grid h-7 w-7 place-items-center rounded-full bg-indigo-100 text-indigo-700"><Sparkles size={13}/></span><div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-500"><LoaderCircle size={14} className="animate-spin text-indigo-600"/>Thinking…</div></div>}
              <div ref={bottomRef}/>
            </div>
            {activeConversation?.messages.length ? <div className="flex shrink-0 flex-wrap gap-1.5 border-t border-slate-100 bg-white px-3 pt-2">{["Give me a practice quiz on this", "Explain the key operators", "Show a simple example"].map((prompt) => <button key={prompt} type="button" onClick={() => setDraft(prompt)} className="rounded-full border border-slate-200 bg-white px-2.5 py-1.5 text-[9px] font-medium text-slate-600 hover:border-indigo-200 hover:text-indigo-700">{prompt}</button>)}</div> : null}
            <div className="shrink-0 border-t border-slate-100 bg-white p-2.5 sm:p-3"><div className="flex items-end gap-2 rounded-xl border border-slate-200 bg-white p-1.5 focus-within:border-indigo-400 focus-within:ring-4 focus-within:ring-indigo-50"><textarea value={draft} onChange={(event) => setDraft(event.target.value)} onKeyDown={onComposerKeyDown} maxLength={2000} rows={1} disabled={!activeConversation || sending} placeholder={activeConversation ? `Ask LearnSphere AI about ${conversationCourseTitle || "your course"}…` : "Start or open a course chat to ask a question…"} className="max-h-28 min-h-10 flex-1 resize-y bg-transparent px-2 py-2 text-xs text-slate-800 outline-none disabled:cursor-not-allowed"/><button type="button" onClick={() => void sendMessage()} disabled={!draft.trim() || sending || !activeConversation} className="flex h-9 shrink-0 items-center gap-1.5 rounded-lg bg-gradient-to-r from-indigo-600 to-blue-500 px-3 text-xs font-bold text-white shadow-sm hover:brightness-105 disabled:cursor-not-allowed disabled:opacity-50"><Send size={13}/>Send</button></div><p className="mt-1.5 text-center text-[9px] text-slate-400">Shift + Enter for a new line. Answers are grounded in your enrolled course materials.</p></div>
          </> : tab === "explain" ? <div className="min-h-0 flex-1 overflow-y-auto p-4 sm:p-5"><div className="mx-auto max-w-3xl"><h2 className="text-base font-bold text-slate-900">Explain a topic</h2><p className="mt-1 text-xs text-slate-500">Share reference content so the explanation stays grounded in your material.</p><div className="mt-4 space-y-3"><div><label htmlFor="explain-topic" className="mb-1.5 block text-xs font-semibold text-slate-700">Topic</label><input id="explain-topic" value={topic} onChange={(event) => setTopic(event.target.value)} minLength={2} maxLength={200} placeholder="e.g. Pointer arithmetic in C" className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-xs outline-none focus:border-indigo-500 focus:ring-4 focus:ring-indigo-50"/></div><div><label htmlFor="reference-content" className="mb-1.5 block text-xs font-semibold text-slate-700">Reference content</label><textarea id="reference-content" value={referenceContent} onChange={(event) => setReferenceContent(event.target.value)} minLength={10} maxLength={30000} rows={7} placeholder="Paste notes or course material to explain…" className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-xs outline-none focus:border-indigo-500 focus:ring-4 focus:ring-indigo-50"/></div><div className="flex gap-2"><button type="button" disabled={generatingExplanation || topic.trim().length < 2 || referenceContent.trim().length < 10} onClick={() => void explain()} className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2.5 text-xs font-semibold text-white disabled:opacity-50">{generatingExplanation ? <LoaderCircle size={14} className="animate-spin"/> : <Sparkles size={14}/>}Explain topic</button><button type="button" onClick={() => { setTopic(""); setReferenceContent(""); setExplanation(""); }} className="rounded-lg border border-slate-200 px-4 py-2.5 text-xs font-semibold text-slate-700">Clear</button></div>{explanation && (
              <StudyResult title="Explanation" content={explanation} />
            )}</div></div></div> : tab === "practice" ? <div className="min-h-0 flex-1 overflow-y-auto p-4 sm:p-5"><div className="mx-auto max-w-3xl"><h2 className="text-base font-bold text-slate-900">Practice question generator</h2><p className="mt-1 text-xs text-slate-500">Generate practice questions for revision. They are previews and are not published.</p><div className="mt-4 grid gap-3 sm:grid-cols-3"><div className="sm:col-span-3"><label htmlFor="practice-topic" className="mb-1.5 block text-xs font-semibold text-slate-700">Topic</label><input id="practice-topic" value={practiceTopic} onChange={(event) => setPracticeTopic(event.target.value)} minLength={2} maxLength={200} placeholder="e.g. Data structures" className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-xs outline-none focus:border-indigo-500 focus:ring-4 focus:ring-indigo-50"/></div><div><label htmlFor="difficulty" className="mb-1.5 block text-xs font-semibold text-slate-700">Difficulty</label><select id="difficulty" value={difficulty} onChange={(event) => setDifficulty(event.target.value as typeof difficulty)} className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-xs"><option value="easy">Easy</option><option value="medium">Medium</option><option value="hard">Hard</option></select></div><div><label htmlFor="question-count" className="mb-1.5 block text-xs font-semibold text-slate-700">Questions</label><input id="question-count" type="number" min={1} max={20} step={1} value={questionCount} onChange={(event) => setQuestionCount(Number(event.target.value))} className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-xs"/></div><div className="flex items-end"><button type="button" disabled={generatingQuestions || practiceTopic.trim().length < 2 || !Number.isInteger(questionCount) || questionCount < 1 || questionCount > 20} onClick={() => void generateQuestions()} className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-indigo-600 px-3 py-2.5 text-xs font-semibold text-white disabled:opacity-50">{generatingQuestions ? <LoaderCircle size={14} className="animate-spin"/> : <WandSparkles size={14}/>}Generate questions</button></div></div>{localQuestions && <p role="status" className="mt-3 text-xs text-slate-600">Gemini is unavailable. Showing built-in C programming exercises.</p>}{practiceQuestions.length > 0 && (
              <PracticeQuiz questions={practiceQuestions} answers={practiceAnswers}
                onChoose={(index, choice) => setPracticeAnswers(previous => previous[index] === undefined ? { ...previous, [index]: choice } : previous)}
                onReset={() => setPracticeAnswers({})} />
            )}</div></div> : (
              <div className="min-h-0 flex-1 overflow-y-auto p-4 sm:p-5">
                <div className="mx-auto max-w-3xl">
                  <h2 className="text-base font-bold text-slate-900">Summarize lesson</h2>
                  <p className="mt-1 text-xs text-slate-500">Paste lesson notes for a summary or ask a short question for a topic overview.</p>
                  <label htmlFor="summary-content" className="mt-4 mb-1.5 block text-xs font-semibold text-slate-700">Lesson content or topic</label>
                  <textarea id="summary-content" value={summaryContent} onChange={(event) => setSummaryContent(event.target.value)}
                    maxLength={50000} rows={8} placeholder="Paste notes or ask a question, such as “How do pointers work in C?”"
                    className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm leading-6 outline-none focus:border-indigo-500 focus:ring-4 focus:ring-indigo-50" />
                  <button type="button" disabled={summarizing || !summaryContent.trim()} onClick={() => void generateSummary()}
                    className="mt-3 inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2.5 text-xs font-semibold text-white disabled:opacity-50">
                    {summarizing ? <LoaderCircle size={14} className="animate-spin"/> : <Zap size={14}/>}Summarize lesson
                  </button>
                  {summary && <StudyResult title="Lesson summary" content={summary} />}
                </div>
              </div>
            )}
        </section>
      </div>
    </div>
  );
}
