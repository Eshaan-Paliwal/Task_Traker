import { useEffect, useState } from "react";
import { CheckCircle, AlertCircle, X } from "lucide-react";

export type NotifType = "success" | "error";

interface NotifItem {
  id: number;
  message: string;
  type: NotifType;
}

let _add: ((msg: string, type: NotifType) => void) | null = null;

export function notify(message: string, type: NotifType = "success") {
  _add?.(message, type);
}

export function NotificationStack() {
  const [items, setItems] = useState<NotifItem[]>([]);
  let counter = 0;

  useEffect(() => {
    _add = (message, type) => {
      const id = ++counter;
      setItems((p) => [...p, { id, message, type }]);
      setTimeout(() => setItems((p) => p.filter((i) => i.id !== id)), 3500);
    };
    return () => { _add = null; };
  }, []);

  function dismiss(id: number) {
    setItems((p) => p.filter((i) => i.id !== id));
  }

  return (
    <div className="fixed bottom-6 right-6 z-[100] flex flex-col gap-2 pointer-events-none">
      {items.map((item) => (
        <div
          key={item.id}
          className={`flex items-center gap-3 px-4 py-3 rounded-xl border shadow-xl pointer-events-auto transition-all
            ${item.type === "success"
              ? "bg-[#131829] border-teal-500/30 text-teal-300"
              : "bg-[#131829] border-red-500/30 text-red-300"
            }`}
          style={{ animation: "slideIn 0.25s ease" }}
        >
          {item.type === "success" ? <CheckCircle size={15} /> : <AlertCircle size={15} />}
          <span className="text-sm">{item.message}</span>
          <button
            onClick={() => dismiss(item.id)}
            className="ml-2 opacity-50 hover:opacity-100 transition-opacity"
          >
            <X size={13} />
          </button>
        </div>
      ))}
      <style>{`
        @keyframes slideIn {
          from { opacity: 0; transform: translateY(8px) scale(0.96); }
          to   { opacity: 1; transform: translateY(0) scale(1); }
        }
      `}</style>
    </div>
  );
}
