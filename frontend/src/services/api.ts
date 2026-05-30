const API_BASE = "http://localhost:8000/api/v1";

const getHeaders = () => {
  const token = localStorage.getItem("token");
  return {
    "Content-Type": "application/json",
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
};

export const api = {
  // Auth
  login: async (username: string, password: string) => {
    const formData = new URLSearchParams();
    formData.append("username", username);
    formData.append("password", password);
    
    const response = await fetch(`${API_BASE}/auth/login`, {
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: formData,
    });
    if (!response.ok) {
      const err = await response.json();
      throw new Error(err.detail || "Incorrect login credentials.");
    }
    return response.json();
  },

  register: async (userIn: any) => {
    const response = await fetch(`${API_BASE}/auth/register`, {
      method: "POST",
      headers: getHeaders(),
      body: JSON.stringify(userIn),
    });
    if (!response.ok) {
      const err = await response.json();
      throw new Error(err.detail || "Registration failed.");
    }
    return response.json();
  },

  // Products
  getProducts: async (search = "", category = "") => {
    const response = await fetch(`${API_BASE}/products/?search=${search}&category=${category}`, {
      headers: getHeaders(),
    });
    if (!response.ok) throw new Error("Failed to fetch product catalog.");
    return response.json();
  },

  createProduct: async (prod: any) => {
    const response = await fetch(`${API_BASE}/products/`, {
      method: "POST",
      headers: getHeaders(),
      body: JSON.stringify(prod),
    });
    if (!response.ok) throw new Error("Failed to create product.");
    return response.json();
  },

  importProductsExcel: async (file: File) => {
    const token = localStorage.getItem("token");
    const formData = new FormData();
    formData.append("file", file);

    const response = await fetch(`${API_BASE}/products/import-excel`, {
      method: "POST",
      headers: {
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: formData,
    });
    if (!response.ok) {
      const err = await response.json();
      throw new Error(err.detail || "Excel parsing error.");
    }
    return response.json();
  },

  // Customers
  getCustomers: async (search = "") => {
    const response = await fetch(`${API_BASE}/customers/?search=${search}`, {
      headers: getHeaders(),
    });
    if (!response.ok) throw new Error("Failed to fetch customers directory.");
    return response.json();
  },

  createCustomer: async (cust: any) => {
    const response = await fetch(`${API_BASE}/customers/`, {
      method: "POST",
      headers: getHeaders(),
      body: JSON.stringify(cust),
    });
    if (!response.ok) throw new Error("Failed to save customer details.");
    return response.json();
  },

  // Quotations
  getQuotations: async (search = "", status = "") => {
    const response = await fetch(`${API_BASE}/documents/?search=${search}&status=${status}`, {
      headers: getHeaders(),
    });
    if (!response.ok) throw new Error("Failed to load saved quotations.");
    return response.json();
  },

  getQuotation: async (id: number) => {
    const response = await fetch(`${API_BASE}/documents/${id}`, {
      headers: getHeaders(),
    });
    if (!response.ok) throw new Error("Failed to load quotation details.");
    return response.json();
  },

  createQuotation: async (q: any) => {
    const response = await fetch(`${API_BASE}/documents/`, {
      method: "POST",
      headers: getHeaders(),
      body: JSON.stringify(q),
    });
    if (!response.ok) throw new Error("Failed to save quotation workspace.");
    return response.json();
  },

  updateQuotation: async (id: number, q: any) => {
    const response = await fetch(`${API_BASE}/documents/${id}`, {
      method: "PUT",
      headers: getHeaders(),
      body: JSON.stringify(q),
    });
    if (!response.ok) throw new Error("Failed to update quotation workspace.");
    return response.json();
  },

  duplicateQuotation: async (id: number, newNumber: string) => {
    const response = await fetch(`${API_BASE}/documents/${id}/duplicate?new_number=${encodeURIComponent(newNumber)}`, {
      method: "POST",
      headers: getHeaders(),
    });
    if (!response.ok) {
      const err = await response.json();
      throw new Error(err.detail || "Duplication error.");
    }
    return response.json();
  },

  getPdfUrl: (id: number) => {
    return `${API_BASE}/documents/${id}/pdf?token=${localStorage.getItem("token") || ""}`;
  },

  // AI Command System (Legacy)
  aiCommand: async (reqData: {
    command: string;
    blocks: any[];
    tax_type: string;
    discount_amount: number;
    discount_type: string;
    freight_charges: number;
    tcs_percentage: number;
  }) => {
    const response = await fetch(`${API_BASE}/documents/ai/command`, {
      method: "POST",
      headers: getHeaders(),
      body: JSON.stringify(reqData),
    });
    if (!response.ok) throw new Error("AI Command Execution failed.");
    return response.json();
  },

  // AI Intent System (New enterprise pipeline)
  aiIntent: async (reqData: {
    prompt: string;
    quotation_state: {
      items: any[];
      tax_type: string;
      discount_amount: number;
      discount_type: string;
      freight_charges: number;
      tcs_percentage: number;
      subtotal: number;
      cgst_total: number;
      sgst_total: number;
      igst_total: number;
      grand_total: number;
    };
    selected_row_id?: string | null;
    blocks: any[];
    customer_name?: string;
    conversation_history?: {role: string; content: string}[];
  }) => {
    const response = await fetch(`${API_BASE}/documents/ai/intent`, {
      method: "POST",
      headers: getHeaders(),
      body: JSON.stringify(reqData),
    });
    if (!response.ok) {
      const err = await response.json().catch(() => ({}));
      throw new Error(err.detail || "AI Intent processing failed.");
    }
    return response.json();
  },

  // OCR Upload
  uploadDocumentOcr: async (file: File) => {
    const token = localStorage.getItem("token");
    const formData = new FormData();
    formData.append("file", file);

    const response = await fetch(`${API_BASE}/ocr/upload`, {
      method: "POST",
      headers: {
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: formData,
    });
    if (!response.ok) {
      const err = await response.json();
      throw new Error(err.detail || "Document extraction failure.");
    }
    return response.json();
  },

  // Process Excel Column Mappings
  processExcelMapping: async (mappingReq: { filename: string, sheet_name: string, column_mapping: Record<string, string> }) => {
    const response = await fetch(`${API_BASE}/ocr/process-excel-mapping`, {
      method: "POST",
      headers: getHeaders(),
      body: JSON.stringify(mappingReq),
    });
    if (!response.ok) {
      const err = await response.json();
      throw new Error(err.detail || "Excel column mapping process failure.");
    }
    return response.json();
  },

  // Resolve Dependencies
  resolveDependencies: async (blocks: any[]) => {
    const response = await fetch(`${API_BASE}/documents/resolve-dependencies`, {
      method: "POST",
      headers: getHeaders(),
      body: JSON.stringify(blocks),
    });
    if (!response.ok) throw new Error("Graph Engine analysis failure.");
    return response.json();
  },

  getProductDependencies: async (productId: number) => {
    const response = await fetch(`${API_BASE}/products/${productId}/dependencies`, {
      headers: getHeaders(),
    });
    if (!response.ok) throw new Error("Failed to load product accessories.");
    return response.json();
  },

  // AI Proposal Text Generation
  generateProposalText: async (reqData: {
    instruction: string;
    customer_info: any;
    items: any[];
    totals: Record<string, number>;
  }) => {
    const response = await fetch(`${API_BASE}/documents/proposal/generate`, {
      method: "POST",
      headers: getHeaders(),
      body: JSON.stringify(reqData),
    });
    if (!response.ok) throw new Error("AI Proposal Text generation failed.");
    return response.json();
  },

  processLocalFile: async (filePath: string) => {
    const response = await fetch(`${API_BASE}/ocr/process-local-file`, {
      method: "POST",
      headers: getHeaders(),
      body: JSON.stringify({ file_path: filePath }),
    });
    if (!response.ok) {
      const err = await response.json().catch(() => ({}));
      throw new Error(err.detail || "Local file process failure.");
    }
    return response.json();
  }
};
