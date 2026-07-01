import { Shield } from 'lucide-react';
import { MessageList } from './MessageList.jsx';
import { TextInput } from './TextInput.jsx';
import { useChatStore, STEPS } from '../../store/chatStore.js';

export function ChatShell() {
  const messages        = useChatStore(s => s.messages);
  const isTyping        = useChatStore(s => s.isTyping);
  const step            = useChatStore(s => s.step);
  const inputMode       = useChatStore(s => s.inputMode);
  const submitCustomerId = useChatStore(s => s.submitCustomerId);

  const inputDisabled = inputMode !== 'text';

  const handleSend = (text) => {
    if (step === STEPS.CUSTOMER_ID_INPUT) {
      submitCustomerId(text);
    }
  };

  return (
    <div className="flex flex-col h-screen bg-slate-50">
      {/* Header */}
      <div className="bg-blue-700 text-white px-5 py-4 flex items-center gap-3 shadow-md shrink-0">
        <div className="h-10 w-10 rounded-full bg-blue-500 flex items-center justify-center">
          <Shield size={20} className="text-white" />
        </div>
        <div>
          <p className="font-semibold text-base leading-tight">InsClaimsSphere</p>
          <p className="text-xs text-blue-200">Claims Assistant · Always available</p>
        </div>
        <div className="ml-auto flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
          <span className="text-xs text-blue-200">Online</span>
        </div>
      </div>

      {/* Messages */}
      <MessageList messages={messages} isTyping={isTyping} />

      {/* Input */}
      <TextInput onSend={handleSend} disabled={inputDisabled} />
    </div>
  );
}
