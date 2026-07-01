import { useEffect } from 'react';
import { ChatShell } from '../components/chat/ChatShell.jsx';
import { useChatStore } from '../store/chatStore.js';

export default function ChatPage() {
  const init = useChatStore(s => s.init);

  useEffect(() => {
    init();
  }, []);

  return <ChatShell />;
}
