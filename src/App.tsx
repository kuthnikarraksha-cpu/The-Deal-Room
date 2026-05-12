import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Send, RotateCcw, CheckCircle2, ChevronRight, Calculator, Building2, UserCircle2, Briefcase } from 'lucide-react';
import { Message, SimulationState, RECEIPTS, DEAL_SCENARIO, TAX_STEPS } from './types';
import { getPartnerReview } from './lib/gemini';

const App: React.FC = () => {
  const [state, setState] = useState<SimulationState>({
    currentReceiptIndex: 0,
    acceptedReceipts: [],
    chatMessages: [],
    isStarted: false,
    isComplete: false,
    isLoading: false,
    errorMessage: null,
  });

  const [inputValue, setInputValue] = useState('');
  const chatEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [state.chatMessages]);

  const startSimulation = () => {
    const welcomeMessage: Message = {
      role: 'partner',
      text: `Good morning. Welcome to the deal room for the AekaQuest matter. We have a significant transaction on the table involving an Indian manufacturing entity.

I need you to perform a thorough 8-step taxability analysis for each receipt in this transaction. 

Let's begin with the first item: ${RECEIPTS[0].name}. Please submit your full 8-step analysis for review.`,
      timestamp: Date.now(),
    };

    setState(prev => ({
      ...prev,
      isStarted: true,
      chatMessages: [welcomeMessage],
    }));
  };

  const triggerFinalSignOff = async (history: Message[], accepted: number[]) => {
    setState(prev => ({ ...prev, chatMessages: history, isLoading: true, acceptedReceipts: accepted }));
    
    try {
      const signOffText = await getPartnerReview(
        "All receipts have been accepted. I am ready for the Senior Partner Sign-Off Note.",
        history,
        "Final Review",
        true
      );

      const signOffMessage: Message = {
        role: 'partner',
        text: signOffText,
        timestamp: Date.now(),
      };

      setState(prev => ({
        ...prev,
        chatMessages: [...history, signOffMessage],
        isLoading: false,
        isComplete: true,
      }));
    } catch (error) {
      console.error(error);
      setState(prev => ({ ...prev, isLoading: false, errorMessage: "Failed to receive final sign-off." }));
    }
  };

  const handleSendMessage = async () => {
    if (!inputValue.trim() || state.isLoading) return;

    const userMessage: Message = {
      role: 'associate',
      text: inputValue,
      timestamp: Date.now(),
    };

    const newMessages = [...state.chatMessages, userMessage];
    setState(prev => ({ ...prev, chatMessages: newMessages, isLoading: true, errorMessage: null }));
    setInputValue('');

    try {
      const isFinalSignOffRequest = state.acceptedReceipts.length === RECEIPTS.length - 1 && 
        state.chatMessages.some(m => m.text.includes("Decision:\nAccepted — move to next receipt"));

      /* 
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          learnerMessage: inputValue,
          history: newMessages,
          dealScenario: DEAL_SCENARIO,
          currentReceipt: RECEIPTS[state.currentReceiptIndex].name,
          isFinalSignOff: state.acceptedReceipts.length === RECEIPTS.length,
        }),
      });

      const data = await response.json();
      if (data.error) throw new Error(data.error);
      const partnerText = data.text;
      */

      const partnerText = await getPartnerReview(
        inputValue,
        state.chatMessages,
        RECEIPTS[state.currentReceiptIndex].name,
        state.acceptedReceipts.length === RECEIPTS.length
      );

      const partnerMessage: Message = {
        role: 'partner',
        text: partnerText,
        timestamp: Date.now(),
      };

      const updatedHistory = [...newMessages, partnerMessage];

      // Detect acceptance logic
      const isAccepted = partnerText.includes("Accepted — move to next receipt");
      const isFinalSignOff = partnerText.includes("SENIOR PARTNER SIGN-OFF NOTE");

      let nextIndex = state.currentReceiptIndex;
      let accepted = [...state.acceptedReceipts];
      let complete = state.isComplete;

      if (isAccepted) {
        if (!accepted.includes(state.currentReceiptIndex)) {
            accepted.push(state.currentReceiptIndex);
            if (nextIndex < RECEIPTS.length - 1) {
              nextIndex += 1;
            } else {
              // All accepted! Trigger final sign-off automatically
              triggerFinalSignOff(updatedHistory, accepted);
              return;
            }
        }
      }

      if (isFinalSignOff) {
        complete = true;
      }

      setState(prev => ({
        ...prev,
        chatMessages: updatedHistory,
        isLoading: false,
        currentReceiptIndex: nextIndex,
        acceptedReceipts: accepted,
        isComplete: complete,
      }));

    } catch (error) {
      console.error(error);
      setState(prev => ({
        ...prev,
        isLoading: false,
        errorMessage: "The Senior Partner could not respond. Please try again.",
      }));
    }
  };

  const handleReset = () => {
    setState({
      currentReceiptIndex: 0,
      acceptedReceipts: [],
      chatMessages: [],
      isStarted: false,
      isComplete: false,
      isLoading: false,
      errorMessage: null,
    });
    setInputValue('');
  };

  return (
    <div className="h-screen bg-slate-50 flex flex-col font-sans text-slate-900 overflow-hidden">
      {/* Header */}
      <header className="h-16 px-8 flex items-center justify-between bg-white border-b border-slate-200 shrink-0 sticky top-0 z-10">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 bg-slate-900 rounded-md flex items-center justify-center text-white font-bold text-xs">
            AQ
          </div>
          <div>
            <h1 className="text-lg font-bold text-slate-900 leading-none">The Deal Room</h1>
            <p className="text-[10px] text-slate-500 uppercase tracking-widest font-semibold">Taxability Sequence Simulator</p>
          </div>
        </div>
        <div className="flex items-center gap-4">
          <div className="flex items-center bg-emerald-50 px-3 py-1.5 rounded-full border border-emerald-100">
            <div className={`w-2 h-2 rounded-full mr-2 ${state.isComplete ? 'bg-emerald-500 animate-pulse' : 'bg-emerald-500'}`}></div>
            <span className="text-xs font-medium text-emerald-700">
              {state.isComplete ? 'Simulation Complete' : 'Simulation Active'}
            </span>
          </div>
          <button 
            onClick={handleReset}
            className="text-xs font-semibold text-slate-600 hover:text-slate-900 flex items-center gap-1.5 transition-colors"
          >
            <RotateCcw className="w-3 h-3" />
            Reset Session
          </button>
        </div>
      </header>

      <main className="flex-1 flex overflow-hidden">
        {/* Left Panel - Deal Info */}
        <aside className="w-[380px] border-r border-slate-200 p-6 flex flex-col gap-8 bg-white overflow-y-auto scroll-area">
          <section className="shrink-0">
            <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-3">Deal Summary</h3>
            <div className="card-warm p-4 shadow-sm">
              <p className="text-sm text-slate-900 font-semibold mb-1">Manufacturing Co. Acquisition</p>
              <p className="text-xs text-slate-600 leading-relaxed mb-3 italic">
                "{DEAL_SCENARIO}"
              </p>
              <div className="space-y-2">
                <div className="flex justify-between text-xs border-b border-slate-100 pb-1">
                  <span className="text-slate-500">Jurisdiction</span>
                  <span className="font-medium">India</span>
                </div>
                <div className="flex justify-between text-xs border-b border-slate-100 pb-1">
                  <span className="text-slate-500">Tax Year</span>
                  <span className="font-medium">2026-27</span>
                </div>
                <div className="flex justify-between text-xs">
                  <span className="text-slate-500">Primary Equity</span>
                  <span className="font-medium">₹180 Cr</span>
                </div>
              </div>
            </div>
          </section>

          <section className="flex flex-col shrink-0">
            <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-3">Receipt Progress</h3>
            
            <div className="flex gap-1 mb-4">
              {RECEIPTS.map((_, idx) => (
                <div 
                  key={idx}
                  className={`flex-1 h-1.5 rounded-full transition-colors duration-500 ${
                    state.acceptedReceipts.includes(idx) ? 'bg-emerald-500' :
                    state.currentReceiptIndex === idx ? 'bg-slate-900' : 'bg-slate-200'
                  }`}
                />
              ))}
            </div>

            <div className="bg-slate-50 p-4 rounded-xl mb-6 border border-slate-100">
              <p className="text-[10px] uppercase font-bold text-slate-400 mb-1">Current Focus</p>
              <p className="text-sm font-semibold text-slate-900">
                {state.currentReceiptIndex + 1}. {RECEIPTS[state.currentReceiptIndex].name}
              </p>
            </div>

            <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-3">8-Step Sequence</h3>
            <div className="space-y-3">
              {TAX_STEPS.map((step, idx) => (
                <div 
                  key={idx}
                  className={`flex items-start gap-3 text-xs transition-opacity duration-300 ${
                    state.isStarted ? 'opacity-100' : 'opacity-40'
                  }`}
                >
                  <div className={`w-5 h-5 rounded-full border flex items-center justify-center shrink-0 text-[10px] font-medium mt-0.5 ${
                    state.currentReceiptIndex > 0 || state.acceptedReceipts.length > 0
                      ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                      : 'border-slate-300 text-slate-500'
                  }`}>
                    {idx + 1}
                  </div>
                  <span className="text-slate-600 leading-tight">{step.split(' — ')[1]}</span>
                </div>
              ))}
            </div>
          </section>
        </aside>

        {/* Right Panel - Chat Panel */}
        <section className="flex-1 flex flex-col bg-white overflow-hidden relative">
          {!state.isStarted ? (
            <div className="flex-1 flex flex-col items-center justify-center p-12 text-center animate-in fade-in duration-700">
              <div className="w-20 h-20 bg-slate-50 rounded-full flex items-center justify-center mb-8 border border-slate-100 shadow-inner">
                <Building2 className="w-10 h-10 text-slate-400" />
              </div>
              <h2 className="text-2xl font-semibold text-slate-900 mb-3">Senior Partner Simulation</h2>
              <p className="text-slate-500 max-w-md leading-relaxed mb-10">
                You are assigned to the AekaQuest transaction. Submit your taxability analysis for the three key receipts to the Senior Partner for review.
              </p>
              <button
                onClick={startSimulation}
                className="bg-slate-900 text-white px-8 py-3.5 rounded-full font-semibold shadow-lg shadow-slate-900/20 hover:bg-slate-800 transition-all active:scale-95"
              >
                Start Simulation
              </button>
            </div>
          ) : (
            <>
              {/* Chat Messages */}
              <div className="flex-1 overflow-y-auto p-8 space-y-6">
                <AnimatePresence initial={false}>
                  {state.chatMessages.map((msg, idx) => (
                    <motion.div
                      key={idx}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.3 }}
                      className={`flex ${msg.role === 'partner' ? 'justify-start' : 'justify-end'}`}
                    >
                      <div className={`flex gap-3 max-w-[85%] ${msg.role === 'partner' ? 'flex-row' : 'flex-row-reverse'}`}>
                        <div className={`w-10 h-10 rounded-full flex-shrink-0 flex items-center justify-center border ${
                          msg.role === 'partner' ? 'bg-slate-200 border-slate-300' : 'bg-slate-900 border-slate-900 text-white'
                        }`}>
                          <span className="text-xs font-bold">{msg.role === 'partner' ? 'SP' : 'JA'}</span>
                        </div>
                        <div className={`flex flex-col gap-2 max-w-[80%] ${msg.role === 'partner' ? 'items-start' : 'items-end'}`}>
                          <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                            {msg.role === 'partner' ? 'Senior Partner' : 'Junior Associate'}
                          </p>
                          <div className={`p-4 shadow-sm text-sm leading-relaxed ${
                            msg.role === 'partner' ? 'chat-bubble-partner text-slate-700' : 'chat-bubble-user'
                          }`}>
                            <div className="whitespace-pre-wrap font-medium">
                              {msg.text}
                            </div>
                          </div>
                        </div>
                      </div>
                    </motion.div>
                  ))}
                  {state.isLoading && (
                    <motion.div
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      className="flex justify-start"
                    >
                      <div className="bg-slate-50 border border-slate-100 p-4 rounded-2xl rounded-tl-none flex items-center gap-2 ml-11">
                        <div className="w-1.5 h-1.5 bg-slate-300 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                        <div className="w-1.5 h-1.5 bg-slate-300 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                        <div className="w-1.5 h-1.5 bg-slate-300 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
                <div ref={chatEndRef} />
              </div>

              {/* Input Area */}
              <div className="p-6 bg-white border-t border-slate-200 shrink-0">
                {state.errorMessage && (
                  <div className="bg-rose-50 border border-rose-100 text-rose-600 text-[10px] font-bold uppercase tracking-wider p-3 rounded-lg mb-4 flex items-center justify-between">
                    <span>{state.errorMessage}</span>
                    <button onClick={handleSendMessage} className="underline">Retry</button>
                  </div>
                )}
                
                <div className="relative flex flex-col gap-3">
                  <textarea
                    disabled={state.isLoading || state.isComplete}
                    value={inputValue}
                    onChange={(e) => setInputValue(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && !e.shiftKey) {
                        e.preventDefault();
                        handleSendMessage();
                      }
                    }}
                    placeholder={state.isComplete ? "Simulation complete" : "Type your 8-step analysis here..."}
                    className="w-full h-32 p-4 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:ring-1 focus:ring-slate-900 focus:outline-none resize-none transition-all disabled:opacity-50"
                  />
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                       <p className="text-[10px] text-slate-400 font-semibold uppercase tracking-widest">
                        AekaQuest Performance Lab
                      </p>
                    </div>
                    <div className="flex items-center gap-3">
                      <button
                        onClick={handleReset}
                        className="px-4 py-2 text-xs font-semibold bg-slate-100 hover:bg-slate-200 rounded-lg text-slate-600 transition-colors"
                      >
                        Reset
                      </button>
                      <button
                        disabled={!inputValue.trim() || state.isLoading || state.isComplete}
                        onClick={handleSendMessage}
                        className="px-6 py-2 bg-slate-900 text-white text-xs font-bold rounded-lg shadow-lg hover:shadow-xl disabled:bg-slate-200 disabled:shadow-none transition-all flex items-center gap-2"
                      >
                        {state.isLoading ? 'Reviewing...' : (
                          <>
                            Submit Analysis
                            <Send className="w-3 h-3" />
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </>
          )}
        </section>
      </main>
    </div>
  );
};

export default App;
