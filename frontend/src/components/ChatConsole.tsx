import React, { useState, useRef, useEffect } from 'react';
import { Send, Terminal, ChevronDown, ChevronUp, Hash } from 'lucide-react';

interface Message {
  id: string;
  sender: 'user' | 'assistant';
  text: string;
  thinking?: string;
  nodeList?: string[];
  isPending?: boolean;
}

interface ChatConsoleProps {
  messages: Message[];
  onSendMessage: (query: string) => void;
  onCitationClick: (sectionTitle: string) => void;
  isGenerating: boolean;
}

export const ChatConsole: React.FC<ChatConsoleProps> = ({
  messages,
  onSendMessage,
  onCitationClick,
  isGenerating,
}) => {
  const [query, setQuery] = useState('');
  const historyEndRef = useRef<HTMLDivElement>(null);

  // Auto-scroll to bottom of chat history when a new message arrives
  useEffect(() => {
    historyEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isGenerating]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!query.trim() || isGenerating) return;
    onSendMessage(query);
    setQuery('');
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit(e);
    }
  };

  const parseInlineElements = (text: string) => {
    if (!text) return [];
    
    const combinedRegex = /(\([^),]+,\s*(?:Page|p\.)\s*[^)]+\))|(\*\*([^*]+)\*\*)|(`([^`]+)`)/g;
    let lastIndex = 0;
    const elements: React.ReactNode[] = [];
    let match;
    combinedRegex.lastIndex = 0;
    let keyCounter = 0;
    
    while ((match = combinedRegex.exec(text)) !== null) {
      if (match.index > lastIndex) {
        elements.push(<span key={`txt-${keyCounter++}`}>{text.substring(lastIndex, match.index)}</span>);
      }
      
      const [, citation, boldFull, boldText, codeFull, codeText] = match;
      
      if (citation) {
        const cleanCitation = citation.slice(1, -1);
        const commaIndex = cleanCitation.lastIndexOf(',');
        if (commaIndex !== -1) {
          const sectionTitle = cleanCitation.substring(0, commaIndex).trim();
          const pageInfo = cleanCitation.substring(commaIndex + 1).trim();
          elements.push(
            <button
              key={`cit-${keyCounter++}`}
              className="citation-pill"
              onClick={() => onCitationClick(sectionTitle)}
              title={`Jump to section: ${sectionTitle}`}
            >
              <Hash size={10} style={{ opacity: 0.6 }} />
              {sectionTitle} • {pageInfo}
            </button>
          );
        } else {
          elements.push(<span key={`cit-${keyCounter++}`}>{citation}</span>);
        }
      } else if (boldFull) {
        elements.push(<strong key={`bld-${keyCounter++}`} style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{boldText}</strong>);
      } else if (codeFull) {
        elements.push(
          <code 
            key={`cod-${keyCounter++}`} 
            style={{ 
              fontFamily: 'var(--font-mono)', 
              fontSize: '11px', 
              background: 'rgba(255, 255, 255, 0.05)', 
              padding: '2px 5px', 
              borderRadius: '3px', 
              border: '1px solid var(--border-default)',
              color: 'var(--accent-cyan)'
            }}
          >
            {codeText}
          </code>
        );
      }
      
      lastIndex = combinedRegex.lastIndex;
    }
    
    if (lastIndex < text.length) {
      elements.push(<span key={`txt-${keyCounter++}`}>{text.substring(lastIndex)}</span>);
    }
    
    return elements;
  };

  const renderMessageContent = (text: string) => {
    if (!text) return null;
    
    const lines = text.split('\n');
    
    return (
      <div className="rich-message-content" style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
        {lines.map((line, lineIdx) => {
          const trimmed = line.trim();
          
          if (trimmed.startsWith('- ') || trimmed.startsWith('* ')) {
            const content = line.substring(line.indexOf(' ') + 1);
            return (
              <div 
                key={`line-${lineIdx}`} 
                style={{ 
                  display: 'flex', 
                  alignItems: 'flex-start', 
                  gap: '6px', 
                  paddingLeft: '8px',
                  lineHeight: '1.6'
                }}
              >
                <span style={{ color: 'var(--text-muted)', userSelect: 'none', marginTop: '1px' }}>•</span>
                <span style={{ flex: 1 }}>{parseInlineElements(content)}</span>
              </div>
            );
          }
          
          const numListRegex = /^(\d+)\.\s+(.*)$/;
          const numMatch = trimmed.match(numListRegex);
          if (numMatch) {
            const [_, num, content] = numMatch;
            return (
              <div 
                key={`line-${lineIdx}`} 
                style={{ 
                  display: 'flex', 
                  alignItems: 'flex-start', 
                  gap: '6px', 
                  paddingLeft: '8px',
                  lineHeight: '1.6'
                }}
              >
                <span style={{ color: 'var(--text-muted)', fontFamily: 'var(--font-mono)', fontSize: '11px', userSelect: 'none', marginTop: '2.5px' }}>{num}.</span>
                <span style={{ flex: 1 }}>{parseInlineElements(content)}</span>
              </div>
            );
          }
          
          if (!trimmed) {
            return <div key={`line-${lineIdx}`} style={{ height: '4px' }} />;
          }
          
          return (
            <p key={`line-${lineIdx}`} style={{ margin: 0, lineHeight: '1.6' }}>
              {parseInlineElements(line)}
            </p>
          );
        })}
      </div>
    );
  };

  return (
    <div className="chat-container">
      <div className="chat-history">
        {messages.length === 0 && (
          <div style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            height: '100%',
            color: 'var(--text-muted)',
            gap: '12px',
            padding: '40px 20px',
            textAlign: 'center'
          }}>
            <Terminal size={32} className="text-muted" style={{ opacity: 0.4 }} />
            <div style={{ fontSize: '14px', fontWeight: 600, letterSpacing: '-0.2px' }}>Interactive Workspace Query</div>
            <p style={{ fontSize: '12px', color: 'var(--text-secondary)', maxWidth: '340px' }}>
              Ask a question about the document. The vectorless search traces the outline structure and retrieves cited findings.
            </p>
          </div>
        )}

        {messages.map((msg) => (
          <div key={msg.id} className={`chat-bubble-container ${msg.sender}`}>
            <div className="chat-bubble">
              {msg.isPending ? (
                <div className="skeleton-loader">
                  <div className="skeleton-line"></div>
                  <div className="skeleton-line"></div>
                  <div className="skeleton-line"></div>
                </div>
              ) : (
                <div style={{ whiteSpace: 'pre-wrap' }}>
                  {renderMessageContent(msg.text)}
                </div>
              )}
            </div>

            {/* Render Thinking Block if available */}
            {msg.thinking && !msg.isPending && (
              <ThinkingBox thinking={msg.thinking} />
            )}
          </div>
        ))}
        <div ref={historyEndRef} />
      </div>

      <form className="chat-input-bar" onSubmit={handleSubmit}>
        <div className="chat-input-container">
          <textarea
            className="chat-textarea"
            placeholder={isGenerating ? "Analyzing document contents..." : "Query document outline structure..."}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={handleKeyDown}
            disabled={isGenerating}
          />
          <button 
            type="submit" 
            className="send-btn" 
            disabled={!query.trim() || isGenerating}
            title="Send query"
          >
            <Send size={16} />
          </button>
        </div>
      </form>
    </div>
  );
};

// Collapsible Thinking Container
const ThinkingBox: React.FC<{ thinking: string }> = ({ thinking }) => {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <div className="thinking-container">
      <div className="thinking-header" onClick={() => setIsOpen(!isOpen)}>
        <div className="thinking-header-left">
          <Terminal size={12} style={{ opacity: 0.8 }} />
          <span style={{ fontFamily: 'var(--font-mono)', fontSize: '10px', letterSpacing: '0.5px' }}>Tree Search Trace</span>
        </div>
        {isOpen ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
      </div>
      {isOpen && (
        <div className="thinking-body">
          {thinking}
        </div>
      )}
    </div>
  );
};
export type { Message };
