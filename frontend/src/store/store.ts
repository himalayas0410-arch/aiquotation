import { create } from 'zustand';

// Type declarations
export interface LineItem {
  id?: string;                   // Stable UUID — set on first AI processing
  product_name: string;
  technical_description: string;
  hsn_sac: string;
  qty: number;
  unit: string;
  unit_rate: number;
  gst_percentage: number;
  taxable_amount?: number;
  discounted_taxable?: number;
  cgst_amount?: number;
  sgst_amount?: number;
  igst_amount?: number;
  tax_amount?: number;
  total_amount?: number;
  sn?: number;
}

/** Proposal returned by /ai/intent — shows before/after diff */
export interface RowMutationDiff {
  row_id: string;
  product_name: string;
  field: string;
  before: number;
  after: number;
}

export interface MutationProposal {
  intent: string;
  scope: string;
  description: string;
  row_diffs: RowMutationDiff[];
  grand_total_before: number;
  grand_total_after: number;
  new_blocks: DocumentBlock[];
  new_tax_type?: string;
  new_discount_amount?: number;
  new_discount_type?: string;
  new_freight_charges?: number;
  new_tcs_percentage?: number;
}

export interface DocumentBlock {
  id: string;
  type: 'header' | 'customer' | 'table' | 'text' | 'terms' | 'signature';
  content: Record<string, any>;
}

export interface QuotationState {
  id: number | null;
  quotation_number: string;
  customer_name: string;
  customer_id: number | null;
  customer_address: string;
  customer_gstin: string;
  date: string;
  subject: string;
  
  // Modifiers
  discount_amount: number;
  discount_type: 'absolute' | 'percentage';
  tax_type: 'CGST_SGST' | 'IGST';
  tcs_percentage: number;
  freight_charges: number;
  
  // Totals
  subtotal: number;
  cgst_total: number;
  sgst_total: number;
  igst_total: number;
  tcs_amount: number;
  grand_total: number;
  amount_in_words: string;
  
  blocks: DocumentBlock[];
  status: 'draft' | 'finalized';
  version: number;
}

interface AppStore {
  token: string | null;
  username: string | null;
  role: string | null;
  
  activeQuotation: QuotationState | null;
  history: any[];
  products: any[];
  suggestions: any[];
  isLoading: boolean;
  theme: 'light' | 'dark';
  extractionReview: {
    file_type: 'pdf_image' | 'excel_csv';
    filename: string;
    customer: {
      name: string;
      address: string;
      gstin: string;
      phone: string;
      email: string;
    };
    items: Array<{
      raw_name: string;
      matched_product_id: number | null;
      matched_name: string | null;
      confidence: number;
      qty: number;
      unit_rate: number;
      gst_percentage: number;
      hsn_sac: string;
      technical_description: string;
      ignored: boolean;
    }>;
  } | null;
  excelMapping: {
    filename: string;
    sheets: string[];
    selected_sheet: string;
    headers: string[];
    suggested_mapping: Record<string, string>;
    raw_rows: string[][];
  } | null;
  selectedLineItemIndex: number | null;

  // Actions
  login: (token: string, username: string, role: string) => void;
  logout: () => void;
  setTheme: (theme: 'light' | 'dark') => void;
  setActiveQuotation: (q: Partial<QuotationState>) => void;
  updateQuotationMetadata: (meta: Partial<QuotationState>) => void;
  
  // Blocks
  updateBlockContent: (blockId: string, content: Record<string, any>) => void;
  addBlock: (type: 'text' | 'terms') => void;
  deleteBlock: (blockId: string) => void;
  reorderBlocks: (newBlocks: DocumentBlock[]) => void;
  
  // Table Items
  updateLineItem: (itemIndex: number, field: keyof LineItem, value: any) => void;
  addLineItem: (item: LineItem) => void;
  deleteLineItem: (itemIndex: number) => void;
  
  // Suggestions & Cache loaders
  setSuggestions: (sugs: any[]) => void;
  setProducts: (prods: any[]) => void;
  setHistory: (history: any[]) => void;
  setLoading: (isLoading: boolean) => void;
  setExtractionReview: (review: any) => void;
  setExcelMapping: (mapping: any) => void;
  setSelectedLineItemIndex: (idx: number | null) => void;
  updateExtractionReviewItem: (index: number, field: string, value: any) => void;
  approveExtractionReview: () => void;
  clearReviewState: () => void;

  // AI Intent & Mutation State
  pendingMutation: MutationProposal | null;
  setPendingMutation: (proposal: MutationProposal | null) => void;
  applyMutation: () => void;
  rejectMutation: () => void;

  // Undo / Redo
  undoStack: QuotationState[];
  redoStack: QuotationState[];
  undo: () => void;
  redo: () => void;

  // Calculators
  recalculate: () => void;
}

const defaultBlocks = (): DocumentBlock[] => [
  { id: 'b-head', type: 'header', content: { company: 'TRANSOFT INFOTECH', logo: true } },
  { id: 'b-cust', type: 'customer', content: { name: 'New Customer', address: '', gstin: '', phone: '', email: '' } },
  { id: 'b-tbl', type: 'table', content: { items: [] } },
  { id: 'b-trms', type: 'terms', content: { title: 'Terms & Conditions', body: 'Payment Terms: Against Delivery\nWe look forward to your favorable response to our proposal. We trust that you will find our offer competitive and would be pleased to receive your valued order. Should you require any further information or clarification, please feel free to contact us. We are committed to delivering the best products and services to your organization and assure you of our highest level of service at all times.' } },
  { id: 'b-sig', type: 'signature', content: { signer_name: 'Gopal Agarwal(9837066344)' } }
];

export const useAppStore = create<AppStore>((set, get) => ({
  token: localStorage.getItem('token'),
  username: localStorage.getItem('username'),
  role: localStorage.getItem('role'),
  
  activeQuotation: {
    id: null,
    quotation_number: `TI/${new Date().getFullYear()}/${Math.floor(1000 + Math.random() * 9000)}`,
    customer_name: 'New Customer',
    customer_id: null,
    customer_address: '',
    customer_gstin: '',
    date: new Date().toISOString().split('T')[0],
    subject: '',
    discount_amount: 0,
    discount_type: 'absolute',
    tax_type: 'CGST_SGST',
    tcs_percentage: 0,
    freight_charges: 0,
    subtotal: 0,
    cgst_total: 0,
    sgst_total: 0,
    igst_total: 0,
    tcs_amount: 0,
    grand_total: 0,
    amount_in_words: 'Zero Rupees Only',
    blocks: defaultBlocks(),
    status: 'draft',
    version: 1
  },
  history: [],
  products: [],
  suggestions: [],
  isLoading: false,
  theme: (localStorage.getItem('theme') as 'light' | 'dark') || 'dark',
  extractionReview: null,
  excelMapping: null,
  selectedLineItemIndex: null,
  pendingMutation: null,
  undoStack: [],
  redoStack: [],

  login: (token, username, role) => {
    localStorage.setItem('token', token);
    localStorage.setItem('username', username);
    localStorage.setItem('role', role);
    set({ token, username, role });
  },
  
  logout: () => {
    localStorage.removeItem('token');
    localStorage.removeItem('username');
    localStorage.removeItem('role');
    set({ token: null, username: null, role: null });
  },

  setTheme: (theme) => {
    localStorage.setItem('theme', theme);
    if (theme === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
    set({ theme });
  },

  setActiveQuotation: (q) => {
    set((state) => {
      const active = { ...state.activeQuotation, ...q } as QuotationState;
      return { activeQuotation: active };
    });
    get().recalculate();
  },

  updateQuotationMetadata: (meta) => {
    set((state) => {
      if (!state.activeQuotation) return {};
      // Sync customer block with core customer info
      const blocks = state.activeQuotation.blocks.map(b => {
        if (b.type === 'customer') {
          return {
            ...b,
            content: {
              ...b.content,
              name: meta.customer_name !== undefined ? meta.customer_name : b.content.name,
              address: meta.customer_address !== undefined ? meta.customer_address : b.content.address,
              gstin: meta.customer_gstin !== undefined ? meta.customer_gstin : b.content.gstin,
            }
          };
        }
        return b;
      });
      return {
        activeQuotation: {
          ...state.activeQuotation,
          ...meta,
          blocks
        }
      };
    });
    get().recalculate();
  },

  updateBlockContent: (blockId, content) => {
    set((state) => {
      if (!state.activeQuotation) return {};
      
      const blocks = state.activeQuotation.blocks.map((b) => {
        if (b.id === blockId) {
          return { ...b, content: { ...b.content, ...content } };
        }
        return b;
      });
      
      // Mirror updates to customer card if updating customer block
      let metaUpdates = {};
      const targetBlock = state.activeQuotation.blocks.find(b => b.id === blockId);
      if (targetBlock && targetBlock.type === 'customer') {
        metaUpdates = {
          customer_name: content.name !== undefined ? content.name : state.activeQuotation.customer_name,
          customer_address: content.address !== undefined ? content.address : state.activeQuotation.customer_address,
          customer_gstin: content.gstin !== undefined ? content.gstin : state.activeQuotation.customer_gstin,
        };
      }

      return {
        activeQuotation: {
          ...state.activeQuotation,
          ...metaUpdates,
          blocks,
          version: state.activeQuotation.version + 1
        }
      };
    });
    get().recalculate();
  },

  addBlock: (type) => {
    set((state) => {
      if (!state.activeQuotation) return {};
      const newBlock: DocumentBlock = {
        id: `b-${Math.random().toString(36).substr(2, 9)}`,
        type,
        content: {
          title: type === 'text' ? 'New Proposal Section' : 'Additional Terms',
          body: 'Type details here...'
        }
      };
      
      // Add before signature block (usually last)
      const sigIndex = state.activeQuotation.blocks.findIndex(b => b.type === 'signature');
      const blocks = [...state.activeQuotation.blocks];
      if (sigIndex !== -1) {
        blocks.splice(sigIndex, 0, newBlock);
      } else {
        blocks.push(newBlock);
      }

      return {
        activeQuotation: {
          ...state.activeQuotation,
          blocks,
          version: state.activeQuotation.version + 1
        }
      };
    });
  },

  deleteBlock: (blockId) => {
    set((state) => {
      if (!state.activeQuotation) return {};
      // Header, customer and table and signature are required blocks, cannot be deleted
      const block = state.activeQuotation.blocks.find(b => b.id === blockId);
      if (block && ['header', 'customer', 'table', 'signature'].includes(block.type)) {
         return {};
      }
      return {
        activeQuotation: {
          ...state.activeQuotation,
          blocks: state.activeQuotation.blocks.filter(b => b.id !== blockId),
          version: state.activeQuotation.version + 1
        }
      };
    });
  },

  reorderBlocks: (newBlocks) => {
    set((state) => {
      if (!state.activeQuotation) return {};
      return {
        activeQuotation: {
          ...state.activeQuotation,
          blocks: newBlocks
        }
      };
    });
  },

  updateLineItem: (itemIndex, field, value) => {
    set((state) => {
      if (!state.activeQuotation) return {};
      
      const blocks = state.activeQuotation.blocks.map((b) => {
        if (b.type === 'table') {
          const items = [...(b.content.items || [])];
          if (items[itemIndex]) {
            items[itemIndex] = {
              ...items[itemIndex],
              [field]: value
            };
          }
          return { ...b, content: { ...b.content, items } };
        }
        return b;
      });
      
      return {
        activeQuotation: {
          ...state.activeQuotation,
          blocks
        }
      };
    });
    get().recalculate();
  },

  addLineItem: (item) => {
    set((state) => {
      if (!state.activeQuotation) return {};
      // Stamp a stable ID on every new row
      const newItem = item.id ? item : { ...item, id: Math.random().toString(36).substr(2, 12) };
      const blocks = state.activeQuotation.blocks.map((b) => {
        if (b.type === 'table') {
          const items = [...(b.content.items || []), newItem];
          return { ...b, content: { ...b.content, items } };
        }
        return b;
      });
      return { activeQuotation: { ...state.activeQuotation, blocks } };
    });
    get().recalculate();
  },

  deleteLineItem: (itemIndex) => {
    set((state) => {
      if (!state.activeQuotation) return {};
      
      const blocks = state.activeQuotation.blocks.map((b) => {
        if (b.type === 'table') {
          const items = (b.content.items || []).filter((_: any, idx: number) => idx !== itemIndex);
          return { ...b, content: { ...b.content, items } };
        }
        return b;
      });
      
      return {
        activeQuotation: {
          ...state.activeQuotation,
          blocks
        }
      };
    });
    get().recalculate();
  },

  setSuggestions: (suggestions) => set({ suggestions }),
  setProducts: (products) => set({ products }),
  setHistory: (history) => set({ history }),
  setLoading: (isLoading) => set({ isLoading }),
  setExtractionReview: (review) => set({ extractionReview: review }),
  setExcelMapping: (mapping) => set({ excelMapping: mapping }),
  setSelectedLineItemIndex: (idx) => set({ selectedLineItemIndex: idx }),

  // ─── AI Mutation Preview ─────────────────────────────────────────────────
  setPendingMutation: (proposal) => set({ pendingMutation: proposal }),

  applyMutation: () => {
    const { activeQuotation, pendingMutation, undoStack } = get();
    if (!activeQuotation || !pendingMutation) return;
    // Push current state to undo stack (cap at 20)
    const newUndoStack = [activeQuotation, ...undoStack].slice(0, 20);
    // Apply the proposal to the quotation state
    set({
      undoStack: newUndoStack,
      redoStack: [],
      pendingMutation: null,
      activeQuotation: {
        ...activeQuotation,
        blocks: pendingMutation.new_blocks as any,
        tax_type: (pendingMutation.new_tax_type as any) ?? activeQuotation.tax_type,
        discount_amount: pendingMutation.new_discount_amount ?? activeQuotation.discount_amount,
        discount_type: (pendingMutation.new_discount_type as any) ?? activeQuotation.discount_type,
        freight_charges: pendingMutation.new_freight_charges ?? activeQuotation.freight_charges,
        tcs_percentage: pendingMutation.new_tcs_percentage ?? activeQuotation.tcs_percentage,
        version: activeQuotation.version + 1,
        grand_total: pendingMutation.grand_total_after,
      }
    });
    // Recalculate to sync all derived fields
    get().recalculate();
  },

  rejectMutation: () => set({ pendingMutation: null }),

  // ─── Undo / Redo ─────────────────────────────────────────────────────────
  undo: () => {
    const { activeQuotation, undoStack, redoStack } = get();
    if (!undoStack.length || !activeQuotation) return;
    const [prev, ...rest] = undoStack;
    set({
      undoStack: rest,
      redoStack: [activeQuotation, ...redoStack].slice(0, 20),
      activeQuotation: prev,
    });
    get().recalculate();
  },

  redo: () => {
    const { activeQuotation, redoStack, undoStack } = get();
    if (!redoStack.length || !activeQuotation) return;
    const [next, ...rest] = redoStack;
    set({
      redoStack: rest,
      undoStack: [activeQuotation, ...undoStack].slice(0, 20),
      activeQuotation: next,
    });
    get().recalculate();
  },

  updateExtractionReviewItem: (index, field, value) => {
    set((state) => {
      if (!state.extractionReview) return {};
      const items = [...state.extractionReview.items];
      if (items[index]) {
        items[index] = {
          ...items[index],
          [field]: value
        };
      }
      return {
        extractionReview: {
          ...state.extractionReview,
          items
        }
      };
    });
  },
  approveExtractionReview: () => {
    set((state) => {
      if (!state.activeQuotation || !state.extractionReview) return {};
      
      const approvedItems = state.extractionReview.items
        .filter(item => !item.ignored)
        .map(item => ({
          product_name: item.matched_name || item.raw_name,
          technical_description: item.technical_description,
          hsn_sac: item.hsn_sac,
          qty: item.qty,
          unit: 'Nos',
          unit_rate: item.unit_rate,
          gst_percentage: item.gst_percentage
        }));
        
      const customerInfo = state.extractionReview.customer;
      
      // Update customer block content
      const blocks = state.activeQuotation.blocks.map(b => {
        if (b.type === 'customer') {
          return {
            ...b,
            content: {
              ...b.content,
              name: customerInfo.name || b.content.name,
              address: customerInfo.address || b.content.address,
              gstin: customerInfo.gstin || b.content.gstin,
              phone: customerInfo.phone || b.content.phone,
              email: customerInfo.email || b.content.email,
            }
          };
        }
        if (b.type === 'table') {
          return {
            ...b,
            content: {
              ...b.content,
              items: [...(b.content.items || []), ...approvedItems]
            }
          };
        }
        return b;
      });
      
      return {
        activeQuotation: {
          ...state.activeQuotation,
          customer_name: customerInfo.name || state.activeQuotation.customer_name,
          customer_address: customerInfo.address || state.activeQuotation.customer_address,
          customer_gstin: customerInfo.gstin || state.activeQuotation.customer_gstin,
          blocks,
          version: state.activeQuotation.version + 1
        },
        extractionReview: null,
        excelMapping: null
      };
    });
    get().recalculate();
  },
  clearReviewState: () => set({ extractionReview: null, excelMapping: null }),

  recalculate: () => {
    const state = get().activeQuotation;
    if (!state) return;
    
    // Perform deterministic computations
    const tableBlock = state.blocks.find(b => b.type === 'table');
    if (!tableBlock) return;
    
    const items = tableBlock.content.items || [];
    let preDiscountSubtotal = 0;
    
    // Calculate raw row totals
    const calculatedItems = items.map((item: LineItem) => {
      const qty = Number(item.qty) || 0;
      const rate = Number(item.unit_rate) || 0;
      const taxable = Number((qty * rate).toFixed(2));
      preDiscountSubtotal += taxable;
      return { ...item, qty, unit_rate: rate, taxable_amount: taxable };
    });
    
    preDiscountSubtotal = Number(preDiscountSubtotal.toFixed(2));
    
    // Calculate discount
    let discountVal = 0;
    if (state.discount_type === 'percentage') {
      discountVal = Number((preDiscountSubtotal * (Number(state.discount_amount) / 100)).toFixed(2));
    } else {
      discountVal = Number(Number(state.discount_amount).toFixed(2));
    }
    discountVal = Math.min(discountVal, preDiscountSubtotal);
    
    // Calculate discount factor
    const factor = preDiscountSubtotal > 0 ? (preDiscountSubtotal - discountVal) / preDiscountSubtotal : 1.0;
    
    let totalTaxable = 0;
    let totalCGST = 0;
    let totalSGST = 0;
    let totalIGST = 0;
    
    const finalItems = calculatedItems.map((item: any) => {
      const discountedTaxable = Number((item.taxable_amount * factor).toFixed(2));
      totalTaxable += discountedTaxable;
      
      const gst = Number(item.gst_percentage) || 18;
      let cgst = 0;
      let sgst = 0;
      let igst = 0;
      
      if (state.tax_type === 'CGST_SGST') {
        cgst = Number((discountedTaxable * (gst / 200)).toFixed(2));
        sgst = Number((discountedTaxable * (gst / 200)).toFixed(2));
      } else {
        igst = Number((discountedTaxable * (gst / 100)).toFixed(2));
      }
      
      const taxAmt = Number((cgst + sgst + igst).toFixed(2));
      const totalAmt = Number((discountedTaxable + taxAmt).toFixed(2));
      
      totalCGST += cgst;
      totalSGST += sgst;
      totalIGST += igst;
      
      return {
        ...item,
        discounted_taxable: discountedTaxable,
        cgst_amount: cgst,
        sgst_amount: sgst,
        igst_amount: igst,
        tax_amount: taxAmt,
        total_amount: totalAmt
      };
    });
    
    totalTaxable = Number(totalTaxable.toFixed(2));
    totalCGST = Number(totalCGST.toFixed(2));
    totalSGST = Number(totalSGST.toFixed(2));
    totalIGST = Number(totalIGST.toFixed(2));
    
    const freight = Number(state.freight_charges) || 0;
    const baseForTcs = totalTaxable + totalCGST + totalSGST + totalIGST + freight;
    const tcs = Number((baseForTcs * (Number(state.tcs_percentage) / 100)).toFixed(2));
    const grand = Number((baseForTcs + tcs).toFixed(2));

    // Amount in Words
    const wordConverter = (num: number): string => {
      const rounded = Math.round(num * 100) / 100;
      const rupees = Math.floor(rounded);
      const paise = Math.round((rounded - rupees) * 100);
      
      const convertChunk = (n: number): string => {
        const units = ["", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten",
                       "Eleven", "Twelve", "Thirteen", "Fourteen", "Fifteen", "Sixteen", "Seventeen", "Eighteen", "Nineteen"];
        const tens = ["", "", "Twenty", "Thirty", "Forty", "Fifty", "Sixty", "Seventy", "Eighty", "Ninety"];
        if (n < 20) return units[n];
        return tens[Math.floor(n / 10)] + (n % 10 !== 0 ? " " + units[n % 10] : "");
      };
      
      const convertInteger = (n: number): string => {
        if (n === 0) return "Zero";
        let words = [];
        
        const crores = Math.floor(n / 10000000);
        if (crores > 0) {
          words.push(convertInteger(crores) + " Crore");
          n %= 10000000;
        }
        
        const lakhs = Math.floor(n / 100000);
        if (lakhs > 0) {
          words.push(convertChunk(lakhs) + " Lakh");
          n %= 100000;
        }
        
        const thousands = Math.floor(n / 1000);
        if (thousands > 0) {
          words.push(convertChunk(thousands) + " Thousand");
          n %= 1000;
        }
        
        const hundreds = Math.floor(n / 100);
        if (hundreds > 0) {
          words.push(convertChunk(hundreds) + " Hundred");
          n %= 100;
        }
        
        if (n > 0) {
          if (words.length > 0) words.push("and");
          words.push(convertChunk(n));
        }
        
        return words.join(" ");
      };
      
      const rupeeStr = convertInteger(rupees) + " Rupees";
      const paiseStr = paise > 0 ? " and " + convertChunk(paise) + " Paise" : "";
      return rupeeStr + paiseStr + " Only";
    };

    set((s) => {
      if (!s.activeQuotation) return {};
      
      const updatedBlocks = s.activeQuotation.blocks.map(b => {
        if (b.type === 'table') {
          return {
            ...b,
            content: {
              ...b.content,
              items: finalItems,
              subtotal: preDiscountSubtotal,
              discount_val: discountVal,
              cgst_total: totalCGST,
              sgst_total: totalSGST,
              igst_total: totalIGST,
              freight_charges: freight,
              tcs_percentage: state.tcs_percentage,
              tcs_amount: tcs,
              grand_total: grand,
              amount_in_words: wordConverter(grand)
            }
          };
        }
        return b;
      });

      return {
        activeQuotation: {
          ...s.activeQuotation,
          subtotal: preDiscountSubtotal,
          cgst_total: totalCGST,
          sgst_total: totalSGST,
          igst_total: totalIGST,
          tcs_amount: tcs,
          grand_total: grand,
          amount_in_words: wordConverter(grand),
          blocks: updatedBlocks
        }
      };
    });
  }
}));
