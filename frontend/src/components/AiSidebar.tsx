import React, { useState, useRef, useEffect } from 'react';
import { useAppStore } from '../store/store';
import type { MutationProposal } from '../store/store';
import { api } from '../services/api';
import {
  Send, Sparkles, Loader2, Bot, Info,
  CheckCircle, XCircle, Undo2, Redo2,
  AlertTriangle, TrendingUp, TrendingDown, ArrowRight
} from 'lucide-react';

// ─────────────────────────────────────────────────────────────────────────────

interface ChatMessage {
  sender: 'user' | 'ai' | 'system';
  text: string;
  proposal?: MutationProposal | null;
  clarification?: string | null;
  isError?: boolean;
}

// ─────────────────────────────────────────────────────────────────────────────
// Mutation Preview Card
// ─────────────────────────────────────────────────────────────────────────────

const MutationPreviewCard: React.FC<{
  proposal: MutationProposal;
  onApply: () => void;
  onReject: () => void;
}> = ({ proposal, onApply, onReject }) => {
  const fmt = (n: number) =>
    `₹${n.toLocaleString('en-IN', { minimumFractionDigits: 2 })}`;

  const gtDiff = proposal.grand_total_after - proposal.grand_total_before;
  const gtUp = gtDiff >= 0;

  return (
    <div className="mt-2 bg-slate-900 border border-blue-500/40 rounded-xl overflow-hidden shadow-lg">
      {/* Header */}
      <div className="px-3 py-2 bg-blue-600/10 border-b border-blue-500/20 flex items-center gap-2">
        <Sparkles className="w-3.5 h-3.5 text-blue-400" />
        <span className="text-[10px] font-bold text-blue-300 uppercase tracking-wider">AI Proposal</span>
        <span className="ml-auto text-[9px] bg-blue-500/20 text-blue-300 border border-blue-500/30 px-1.5 py-0.5 rounded font-mono uppercase">
          {proposal.scope}
        </span>
      </div>

      {/* Description */}
      <div className="px-3 py-2 text-[11px] text-slate-200 font-medium border-b border-slate-800">
        {proposal.description}
      </div>

      {/* Row Diffs */}
      {proposal.row_diffs.length > 0 && (
        <div className="px-3 py-2 space-y-2 border-b border-slate-800">
          {proposal.row_diffs.map((diff, i) => (
            <div key={i} className="text-[10px] bg-slate-950/45 p-2 rounded-lg border border-slate-800/80 space-y-1.5">
              <div className="flex justify-between items-center gap-2">
                <span className="font-semibold text-slate-355 truncate max-w-[150px]" title={diff.product_name}>
                  {diff.product_name}
                </span>
                <span className="text-[8px] uppercase tracking-wider text-slate-500 bg-slate-850 px-1.5 py-0.5 rounded font-mono shrink-0">
                  {diff.field.replace('_', ' ')}
                </span>
              </div>
              <div className="flex items-center gap-1.5 text-slate-400 font-mono text-[9.5px]">
                <span className="line-through text-red-400/85">
                  {diff.field === 'row_total' || diff.field === 'unit_rate' ? fmt(diff.before) : diff.before.toLocaleString('en-IN')}
                </span>
                <ArrowRight className="w-3 h-3 text-slate-600 shrink-0" />
                <span className="text-emerald-400 font-bold">
                  {diff.field === 'row_total' || diff.field === 'unit_rate' ? fmt(diff.after) : diff.after.toLocaleString('en-IN')}
                </span>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Grand Total Summary */}
      {proposal.grand_total_before !== proposal.grand_total_after && (
        <div className="px-3 py-2 border-b border-slate-800 text-[10px] space-y-1.5">
          <div className="flex items-center gap-1.5 text-slate-400 font-medium">
            {gtUp ? (
              <TrendingUp className="w-3.5 h-3.5 text-emerald-400" />
            ) : (
              <TrendingDown className="w-3.5 h-3.5 text-red-400" />
            )}
            <span>Grand Total Impact:</span>
            <span className={`ml-auto text-[9.5px] font-bold px-1.5 py-0.5 rounded font-mono ${gtUp ? 'bg-emerald-950/50 text-emerald-400' : 'bg-red-950/50 text-red-400'}`}>
              {gtUp ? '+' : ''}{fmt(gtDiff)}
            </span>
          </div>
          <div className="flex items-center gap-1.5 text-[9.5px] font-mono text-slate-400">
            <span className="line-through opacity-60">{fmt(proposal.grand_total_before)}</span>
            <ArrowRight className="w-3 h-3 text-slate-650" />
            <span className={`font-bold ${gtUp ? 'text-emerald-400' : 'text-red-400'}`}>
              {fmt(proposal.grand_total_after)}
            </span>
          </div>
        </div>
      )}

      {/* Action Buttons */}
      <div className="px-3 py-2.5 flex gap-2">
        <button
          onClick={onApply}
          className="flex-1 flex items-center justify-center gap-1.5 bg-emerald-600 hover:bg-emerald-500 text-white text-[10px] font-bold py-1.5 rounded-lg transition active:scale-95"
        >
          <CheckCircle className="w-3.5 h-3.5" />
          Apply
        </button>
        <button
          onClick={onReject}
          className="flex-1 flex items-center justify-center gap-1.5 bg-slate-800 hover:bg-red-900/40 border border-slate-700 hover:border-red-500/40 text-slate-300 hover:text-red-400 text-[10px] font-bold py-1.5 rounded-lg transition active:scale-95"
        >
          <XCircle className="w-3.5 h-3.5" />
          Reject
        </button>
      </div>
    </div>
  );
};

// ─────────────────────────────────────────────────────────────────────────────
// Main AI Sidebar
// ─────────────────────────────────────────────────────────────────────────────

export const AiSidebar: React.FC = () => {
  const activeQuotation = useAppStore(state => state.activeQuotation);
  const selectedLineItemIndex = useAppStore(state => state.selectedLineItemIndex);
  const setPendingMutation = useAppStore(state => state.setPendingMutation);
  const applyMutation = useAppStore(state => state.applyMutation);
  const rejectMutation = useAppStore(state => state.rejectMutation);
  const undo = useAppStore(state => state.undo);
  const redo = useAppStore(state => state.redo);
  const undoStack = useAppStore(state => state.undoStack);
  const redoStack = useAppStore(state => state.redoStack);

  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      sender: 'ai',
      text: "I'm your AI Quotation Operations Assistant.\n\nI understand your intent and propose structured changes for you to review before anything is applied.\n\nTry:\n• 'Set CP Plus Camera row total to ₹40,000'\n• 'Increase all rates by 10%'\n• 'Set grand total to ₹2,50,000'\n• 'Apply 5% GST on Camera'\n• 'Add freight charges of ₹2000'"
    }
  ]);
  const [inputValue, setInputValue] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [activeMsgIndex, setActiveMsgIndex] = useState<number | null>(null);
  const chatEndRef = useRef<HTMLDivElement>(null);

  // Conversation memory — sent with each prompt so the LLM has session context
  const [conversationHistory, setConversationHistory] = useState<{role: string; content: string}[]>([]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isLoading]);

  // Build live quotation state snapshot for the AI
  const buildLiveState = () => {
    if (!activeQuotation) return null;
    const tableBlock = activeQuotation.blocks.find(b => b.type === 'table');
    const rawItems = tableBlock?.content?.items || [];

    // Get the selected row ID if any
    const selectedRowId = selectedLineItemIndex !== null
      ? rawItems[selectedLineItemIndex]?.id ?? null
      : null;

    const items = rawItems.map((item: any) => ({
      id: item.id || '',
      product_name: item.product_name || '',
      qty: Number(item.qty) || 0,
      unit_rate: Number(item.unit_rate) || 0,
      gst_percentage: Number(item.gst_percentage) || 18,
      taxable_amount: Number(item.taxable_amount) || 0,
      tax_amount: Number(item.tax_amount) || 0,
      total_amount: Number(item.total_amount) || 0,
      hsn_sac: item.hsn_sac || '',
      unit: item.unit || 'Nos',
    }));

    return {
      quotation_state: {
        items,
        tax_type: activeQuotation.tax_type,
        discount_amount: activeQuotation.discount_amount,
        discount_type: activeQuotation.discount_type,
        freight_charges: activeQuotation.freight_charges,
        tcs_percentage: activeQuotation.tcs_percentage,
        subtotal: activeQuotation.subtotal,
        cgst_total: activeQuotation.cgst_total,
        sgst_total: activeQuotation.sgst_total,
        igst_total: activeQuotation.igst_total,
        grand_total: activeQuotation.grand_total,
      },
      selected_row_id: selectedRowId,
      blocks: activeQuotation.blocks,
      customer_name: activeQuotation.customer_name || undefined,
      conversation_history: conversationHistory.length > 0 ? conversationHistory : undefined,
    };
  };

  const handleApplyAtIndex = (msgIdx: number, proposal: MutationProposal) => {
    setPendingMutation(proposal);
    applyMutation();
    setMessages(prev => prev.map((m, i) =>
      i === msgIdx ? { ...m, proposal: null, text: m.text + '\n\n✅ Applied to quotation.' } : m
    ));
    // Record in conversation memory
    setConversationHistory(prev => [...prev, { role: 'system', content: `Applied: ${proposal.description}` }]);
  };

  const handleRejectAtIndex = (msgIdx: number) => {
    rejectMutation();
    setMessages(prev => prev.map((m, i) =>
      i === msgIdx ? { ...m, proposal: null, text: m.text + '\n\n❌ Change rejected.' } : m
    ));
    setConversationHistory(prev => [...prev, { role: 'system', content: 'User rejected the last proposal.' }]);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputValue.trim() || !activeQuotation) return;

    const userCommand = inputValue.trim();
    setInputValue('');
    setMessages(prev => [...prev, { sender: 'user', text: userCommand }]);
    setIsLoading(true);

    // Append user command to conversation memory
    setConversationHistory(prev => [...prev, { role: 'user', content: userCommand }]);

    const liveState = buildLiveState();
    if (!liveState) {
      setMessages(prev => [...prev, { sender: 'ai', text: 'No active quotation found.', isError: true }]);
      setIsLoading(false);
      return;
    }

    try {
      const response = await api.aiIntent({
        prompt: userCommand,
        ...liveState,
      });

      const msgIdx = messages.length + 1; // +1 for the user message we just added

      if (!response.success) {
        // Ambiguous or validation error
        setMessages(prev => [...prev, {
          sender: 'ai',
          text: response.message,
          clarification: response.clarification_needed,
          isError: !response.clarification_needed,
        }]);
        setConversationHistory(prev => [...prev, { role: 'ai', content: response.message }]);
      } else {
        // Success — show proposal preview
        setMessages(prev => [...prev, {
          sender: 'ai',
          text: response.message,
          proposal: response.proposal,
        }]);
        setConversationHistory(prev => [...prev, { role: 'ai', content: `Proposed: ${response.message}` }]);
      }
    } catch (err: any) {
      setMessages(prev => [...prev, {
        sender: 'ai',
        text: `Failed to process request: ${err.message}. Make sure the local backend is running.`,
        isError: true,
      }]);
    } finally {
      setIsLoading(false);
    }
  };

  const rowCount = (() => {
    if (!activeQuotation) return 0;
    const tb = activeQuotation.blocks.find(b => b.type === 'table');
    return tb?.content?.items?.length ?? 0;
  })();

  const selectedRowName = (() => {
    if (selectedLineItemIndex === null || !activeQuotation) return null;
    const tb = activeQuotation.blocks.find(b => b.type === 'table');
    return tb?.content?.items?.[selectedLineItemIndex]?.product_name ?? null;
  })();

  return (
    <div className="h-full flex flex-col bg-slate-900 border-l border-slate-800">

      {/* Header */}
      <div className="p-3 border-b border-slate-800 shrink-0">
        <div className="flex items-center gap-2 mb-2">
          <div className="p-1.5 bg-blue-500/10 rounded-lg border border-blue-500/20 text-blue-400">
            <Sparkles className="w-4 h-4 animate-pulse" />
          </div>
          <div className="flex-1 min-w-0">
            <h3 className="text-sm font-semibold font-outfit text-white truncate">AI Quotation Engine</h3>
            <span className="text-[10px] text-slate-500">Intent-only • Preview before apply</span>
          </div>
          {/* Undo / Redo */}
          <div className="flex gap-1 shrink-0">
            <button
              onClick={undo}
              disabled={undoStack.length === 0}
              title={`Undo (${undoStack.length} available)`}
              className="p-1.5 rounded-lg border border-slate-800 hover:border-slate-600 text-slate-500 hover:text-white disabled:opacity-30 transition"
            >
              <Undo2 className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={redo}
              disabled={redoStack.length === 0}
              title={`Redo (${redoStack.length} available)`}
              className="p-1.5 rounded-lg border border-slate-800 hover:border-slate-600 text-slate-500 hover:text-white disabled:opacity-30 transition"
            >
              <Redo2 className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Context status bar */}
        <div className="flex items-center gap-2 text-[9px] text-slate-600">
          <span className="bg-slate-800 px-1.5 py-0.5 rounded font-mono">
            {rowCount} rows
          </span>
          {selectedRowName && (
            <span className="bg-blue-900/30 border border-blue-700/30 text-blue-400 px-1.5 py-0.5 rounded font-medium truncate max-w-[120px]">
              Selected: {selectedRowName}
            </span>
          )}
          <span className="ml-auto bg-emerald-900/20 border border-emerald-700/30 text-emerald-500 px-1.5 py-0.5 rounded">
            ₹{(activeQuotation?.grand_total ?? 0).toLocaleString('en-IN', { minimumFractionDigits: 0 })}
          </span>
        </div>
      </div>

      {/* Chat Messages */}
      <div className="flex-1 overflow-y-auto p-3 space-y-4 text-xs">
        {messages.map((msg, idx) => (
          <div
            key={idx}
            className={`flex gap-2 ${msg.sender === 'user' ? 'flex-row-reverse' : 'flex-row'} max-w-full`}
          >
            {msg.sender === 'ai' && (
              <div className="w-6 h-6 bg-blue-600/15 border border-blue-500/30 rounded-lg flex items-center justify-center shrink-0 mt-0.5">
                <Bot className="w-3.5 h-3.5 text-blue-400" />
              </div>
            )}

            <div className={`max-w-[88%] ${msg.sender === 'user' ? 'ml-auto' : ''}`}>
              {/* Message bubble */}
              <div className={`px-3 py-2 rounded-xl text-[11px] leading-relaxed whitespace-pre-wrap ${
                msg.sender === 'user'
                  ? 'bg-blue-600 text-white rounded-tr-none'
                  : msg.isError
                  ? 'bg-red-950/40 border border-red-500/30 text-red-300 rounded-tl-none'
                  : 'bg-slate-850 border border-slate-800 text-slate-200 rounded-tl-none'
              }`}>
                {msg.text}
              </div>

              {/* Clarification warning */}
              {msg.clarification && (
                <div className="mt-2 flex gap-1.5 text-[10px] text-amber-400 bg-amber-900/20 border border-amber-700/30 rounded-lg px-2.5 py-2">
                  <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                  <span className="leading-relaxed">{msg.clarification}</span>
                </div>
              )}

              {/* Mutation Preview Card */}
              {msg.proposal && (
                <MutationPreviewCard
                  proposal={msg.proposal}
                  onApply={() => handleApplyAtIndex(idx, msg.proposal!)}
                  onReject={() => handleRejectAtIndex(idx)}
                />
              )}
            </div>
          </div>
        ))}

        {/* Loading indicator */}
        {isLoading && (
          <div className="flex gap-2 max-w-full">
            <div className="w-6 h-6 bg-blue-600/15 border border-blue-500/30 rounded-lg flex items-center justify-center shrink-0">
              <Bot className="w-3.5 h-3.5 text-blue-400 animate-pulse" />
            </div>
            <div className="px-3 py-2 bg-slate-850 border border-slate-800 text-slate-400 rounded-xl rounded-tl-none text-[11px] flex items-center gap-2">
              <Loader2 className="w-3.5 h-3.5 animate-spin text-blue-400" />
              <span>Parsing intent · Computing proposal...</span>
            </div>
          </div>
        )}

        <div ref={chatEndRef} />
      </div>

      {/* Input panel */}
      <div className="p-3 border-t border-slate-800 bg-slate-900/50 shrink-0">
        <form onSubmit={handleSubmit} className="relative">
          <input
            type="text"
            disabled={isLoading || !activeQuotation}
            value={inputValue}
            onChange={e => setInputValue(e.target.value)}
            placeholder={
              selectedRowName
                ? `Command for "${selectedRowName}"...`
                : activeQuotation ? 'e.g. Set Camera total to 40000...' : 'Open a quotation to chat'
            }
            className="w-full bg-slate-950 border border-slate-800 focus:border-blue-500 rounded-xl pl-3 pr-10 py-2.5 text-[11px] text-white placeholder-slate-600 outline-none disabled:opacity-50 transition"
          />
          <button
            type="submit"
            disabled={isLoading || !inputValue.trim() || !activeQuotation}
            className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 bg-blue-600 hover:bg-blue-500 disabled:bg-slate-800 text-white rounded-lg transition active:scale-95"
          >
            <Send className="w-3.5 h-3.5" />
          </button>
        </form>

        <div className="mt-2 flex items-center gap-1.5 text-[9px] text-slate-600">
          <Info className="w-3 h-3 text-slate-600 shrink-0" />
          <span>Changes are previewed before applying. Nothing mutates without your approval.</span>
        </div>
      </div>
    </div>
  );
};
