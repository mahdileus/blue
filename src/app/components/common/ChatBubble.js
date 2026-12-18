export default function ChatBubble({ message, createdAt, user }) {
  const role = user?.role?.toLowerCase();
  const isAdmin = role === "admin" || role === "support";
  const isUser = !isAdmin;

  return (
    <div className={`flex w-full ${isUser ? "justify-end" : "justify-start"} mb-3`}>
      <div className="max-w-[75%] flex flex-col">
        
        <div className="text-[11px] text-gray-400 dark:text-gray-500 mb-1 px-1">
          {createdAt &&
            new Date(createdAt).toLocaleTimeString("fa-IR", {
              hour: "2-digit",
              minute: "2-digit",
            })}
        </div>

        <div
          className={`px-4 py-2 text-sm rounded-2xl border ${
            isUser
              ? "bg-slate-100 border-slate-200 text-slate-800 dark:bg-slate-800 dark:border-slate-700 dark:text-slate-100 rounded-tl-none"
              : "bg-white/70 backdrop-blur border-slate-200 text-slate-800 dark:bg-slate-900/40 dark:border-slate-700 dark:text-slate-100 rounded-tr-none"
          }`}
        >
          {message}
        </div>
      </div>
    </div>
  );
}
