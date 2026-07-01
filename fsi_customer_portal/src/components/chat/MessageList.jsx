import { useEffect, useRef } from 'react';
import { BotMessage } from './BotMessage.jsx';
import { UserMessage } from './UserMessage.jsx';
import { TypingIndicator } from './TypingIndicator.jsx';
import { CustomerVerifyCard } from '../cards/CustomerVerifyCard.jsx';
import { PolicySelectCard } from '../cards/PolicySelectCard.jsx';
import { IncidentTypeCard } from '../cards/IncidentTypeCard.jsx';
import { IncidentDetailsForm } from '../cards/IncidentDetailsForm.jsx';
import { DocumentUploadCard } from '../cards/DocumentUploadCard.jsx';
import { ClaimReviewCard } from '../cards/ClaimReviewCard.jsx';
import { ProcessingCard } from '../cards/ProcessingCard.jsx';
import { DecisionResultCard } from '../cards/DecisionResultCard.jsx';

const CARD_MAP = {
  customer_verify:  CustomerVerifyCard,
  policy_select:    PolicySelectCard,
  incident_type:    IncidentTypeCard,
  incident_details: IncidentDetailsForm,
  document_upload:  DocumentUploadCard,
  claim_review:     ClaimReviewCard,
  processing:       ProcessingCard,
  decision_result:  DecisionResultCard,
};

export function MessageList({ messages, isTyping }) {
  const bottomRef = useRef(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isTyping]);

  return (
    <div className="flex-1 overflow-y-auto py-4 space-y-1">
      {messages.map(msg => {
        if (msg.role === 'user') return <UserMessage key={msg.id} content={msg.content} />;
        if (msg.type === 'card') {
          const Card = CARD_MAP[msg.cardType];
          if (!Card) return null;
          return (
            <div key={msg.id} className="px-4 py-1 flex justify-start">
              <div className="flex items-end gap-2">
                <div className="h-8 w-8 shrink-0" /> {/* spacer matching avatar width */}
                <Card cardData={msg.cardData} />
              </div>
            </div>
          );
        }
        return <BotMessage key={msg.id}>{msg.content}</BotMessage>;
      })}
      {isTyping && <TypingIndicator />}
      <div ref={bottomRef} />
    </div>
  );
}
