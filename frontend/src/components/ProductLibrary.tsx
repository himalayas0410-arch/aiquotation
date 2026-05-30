import React, { useState, useEffect } from 'react';
import { useAppStore } from '../store/store';
import type { LineItem } from '../store/store';
import { api } from '../services/api';
import { Search, Database, Plus, ChevronRight, Package, Shield, Settings, Info } from 'lucide-react';

export const ProductLibrary: React.FC = () => {
  const products = useAppStore(state => state.products);
  const setProducts = useAppStore(state => state.setProducts);
  const addLineItem = useAppStore(state => state.addLineItem);

  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [selectedProduct, setSelectedProduct] = useState<any | null>(null);
  const [accessories, setAccessories] = useState<any[]>([]);
  const [isAccLoading, setIsAccLoading] = useState(false);

  // Load products list if empty
  useEffect(() => {
    const fetchCatalog = async () => {
      try {
        const data = await api.getProducts();
        setProducts(data);
      } catch (err) {
        console.error("Failed to load catalog:", err);
      }
    };
    if (products.length === 0) {
      fetchCatalog();
    }
  }, []);

  // Fetch accessories when a product is clicked
  useEffect(() => {
    const fetchAccessories = async () => {
      if (!selectedProduct) {
        setAccessories([]);
        return;
      }
      setIsAccLoading(true);
      try {
        const data = await api.getProductDependencies(selectedProduct.id);
        setAccessories(data);
      } catch (err) {
        console.error("Failed to load accessories:", err);
        setAccessories([]);
      } finally {
        setIsAccLoading(false);
      }
    };
    fetchAccessories();
  }, [selectedProduct]);

  // Categories
  const categories = ['All', 'CCTV', 'Networking', 'Projectors', 'Accessories', 'Services'];

  // Filter products
  const filteredProducts = products.filter(p => {
    const matchesSearch = (p.name || '').toLowerCase().includes(search.toLowerCase()) ||
      (p.brand && p.brand.toLowerCase().includes(search.toLowerCase())) ||
      (p.keywords && p.keywords.toLowerCase().includes(search.toLowerCase()));
      
    const matchesCategory = selectedCategory === 'All' || 
      (p.category || '').toLowerCase() === selectedCategory.toLowerCase();
      
    return matchesSearch && matchesCategory;
  });

  const handleDragStart = (e: React.DragEvent, prod: any) => {
    // Standard HTML5 drag data transfer
    const dragItem: LineItem = {
      product_name: prod.name,
      technical_description: prod.description_template || prod.name,
      hsn_sac: prod.hsn || '8471',
      qty: 1,
      unit: 'Nos',
      unit_rate: prod.price,
      gst_percentage: prod.gst || 18.0
    };
    e.dataTransfer.setData("application/json", JSON.stringify(dragItem));
    e.dataTransfer.effectAllowed = "copy";
  };

  const handleInsert = (prod: any) => {
    const newItem: LineItem = {
      product_name: prod.name,
      technical_description: prod.description_template || prod.name,
      hsn_sac: prod.hsn || '8471',
      qty: 1,
      unit: 'Nos',
      unit_rate: prod.price,
      gst_percentage: prod.gst || 18.0
    };
    addLineItem(newItem);
  };

  return (
    <div className="flex flex-col h-full bg-slate-950 text-slate-100 border-r border-slate-900 overflow-hidden">
      
      {/* Search and Header */}
      <div className="p-4 border-b border-slate-900 space-y-3 shrink-0">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Database className="w-4 h-4 text-blue-400" />
            <span className="text-xs font-bold uppercase tracking-wider text-slate-300">Catalog Database</span>
          </div>
          <span className="text-[10px] bg-slate-900 border border-slate-800 px-1.5 py-0.5 rounded text-slate-500 font-semibold font-mono">
            {products.length} Products
          </span>
        </div>
        
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-500" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search products, brands, keywords..."
            className="w-full pl-9 pr-3 py-2 bg-slate-900/50 border border-slate-850 rounded-xl text-xs text-white placeholder-slate-600 outline-none focus:border-blue-500 transition"
          />
        </div>
      </div>

      {/* Categories chips list */}
      <div className="px-4 py-2 border-b border-slate-900 flex gap-1.5 overflow-x-auto shrink-0 scrollbar-none">
        {categories.map((cat) => (
          <button
            key={cat}
            onClick={() => setSelectedCategory(cat)}
            className={`px-3 py-1 rounded-full text-[10px] font-bold tracking-wide transition shrink-0 whitespace-nowrap ${
              selectedCategory === cat 
                ? 'bg-blue-600 text-white shadow-glow' 
                : 'bg-slate-900 text-slate-400 hover:text-slate-200 border border-slate-850'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Main split: Catalog List and Detail Preview Panel */}
      <div className="flex-1 flex overflow-hidden">
        
        {/* Left: Products list */}
        <div className={`overflow-y-auto p-4 space-y-2.5 transition-all duration-300 ${selectedProduct ? 'w-1/2 border-r border-slate-900' : 'w-full'}`}>
          {filteredProducts.map((prod) => (
            <div
              key={prod.id}
              draggable
              onDragStart={(e) => handleDragStart(e, prod)}
              onClick={() => setSelectedProduct(prod === selectedProduct ? null : prod)}
              className={`p-3 rounded-xl border transition cursor-grab active:cursor-grabbing group relative select-none ${
                selectedProduct?.id === prod.id
                  ? 'bg-blue-950/20 border-blue-500/40 shadow-sm'
                  : 'bg-slate-900/30 border-slate-850 hover:bg-slate-900/60 hover:border-slate-800'
              }`}
            >
              <div className="flex justify-between items-start gap-1">
                <div>
                  <span className="text-[9px] uppercase font-bold text-slate-500 tracking-wider">
                    {prod.brand || 'General'}
                  </span>
                  <h4 className="text-xs font-semibold text-white group-hover:text-blue-400 transition truncate max-w-[150px] lg:max-w-[200px]" title={prod.name}>
                    {prod.name}
                  </h4>
                </div>
                
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    handleInsert(prod);
                  }}
                  className="p-1 bg-slate-950 hover:bg-blue-600 text-slate-400 hover:text-white rounded border border-slate-850 hover:border-blue-500 transition active:scale-95"
                  title="Insert into document"
                >
                  <Plus className="w-3 h-3" />
                </button>
              </div>

              <div className="flex items-center justify-between mt-2 pt-2 border-t border-slate-900/40">
                <span className="text-[11px] font-mono font-bold text-blue-400">
                  ₹{prod.price.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                </span>
                <span className={`text-[9px] font-semibold px-1.5 py-0.5 rounded ${
                  prod.stock > 0 ? 'bg-slate-900 text-slate-400' : 'bg-red-500/10 text-red-400'
                }`}>
                  {prod.stock > 0 ? `${prod.stock} left` : 'Out of stock'}
                </span>
              </div>
            </div>
          ))}

          {filteredProducts.length === 0 && (
            <div className="text-center py-10 text-slate-600 text-xs italic">
              No matching products found.
            </div>
          )}
        </div>

        {/* Right: Selected Product Preview / Relations Engine panel */}
        {selectedProduct && (
          <div className="w-1/2 flex flex-col h-full bg-slate-900/20 overflow-y-auto">
            
            {/* Header info */}
            <div className="p-4 border-b border-slate-900 space-y-3">
              <div className="flex justify-between items-start">
                <div>
                  <span className="text-[9px] uppercase font-bold text-blue-500 tracking-wider px-2 py-0.5 bg-blue-500/10 border border-blue-500/20 rounded">
                    {selectedProduct.category}
                  </span>
                  <h3 className="text-xs font-bold text-white mt-2 leading-relaxed">{selectedProduct.name}</h3>
                </div>
              </div>
              
              <div className="grid grid-cols-2 gap-2 text-[10px]">
                <div className="bg-slate-905 p-2 rounded-lg border border-slate-850">
                  <div className="text-slate-500 font-semibold">Standard Price</div>
                  <div className="font-mono font-extrabold text-white mt-0.5">₹{selectedProduct.price.toLocaleString('en-IN')}</div>
                </div>
                <div className="bg-slate-905 p-2 rounded-lg border border-slate-850">
                  <div className="text-slate-500 font-semibold">GST Rate</div>
                  <div className="font-semibold text-white mt-0.5">{selectedProduct.gst}%</div>
                </div>
              </div>
            </div>

            {/* Technical Specifications */}
            <div className="p-4 border-b border-slate-900 space-y-2">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-300">
                <Info className="w-3.5 h-3.5 text-slate-500" />
                <span>Technical Specifications</span>
              </div>
              <p className="text-[10px] text-slate-400 leading-relaxed bg-slate-950 p-3 rounded-xl border border-slate-850 font-mono whitespace-pre-line">
                {selectedProduct.description_template || 'No technical specifications provided for this product model.'}
              </p>
            </div>

            {/* Product Relation Engine (Accessories list) */}
            <div className="p-4 space-y-3 flex-1 flex flex-col">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-300">
                <Settings className="w-3.5 h-3.5 text-slate-500" />
                <span>Related Accessories & Extras</span>
              </div>

              {isAccLoading ? (
                <div className="flex items-center justify-center py-6 text-xs text-slate-600">
                  Loading suggestions...
                </div>
              ) : accessories.length > 0 ? (
                <div className="space-y-2 flex-1">
                  {accessories.map((acc: any) => (
                    <div 
                      key={acc.id || acc.product_id}
                      className="p-2.5 bg-slate-900 border border-slate-850 rounded-xl flex items-center justify-between hover:border-slate-800 transition"
                    >
                      <div className="min-w-0 pr-2">
                        <h5 className="text-[10px] font-bold text-white truncate" title={acc.name || acc.required_product?.name}>
                          {acc.name || acc.required_product?.name}
                        </h5>
                        <span className="text-[9px] text-blue-400 font-mono">
                          ₹{(acc.unit_rate || acc.required_product?.price || 0).toLocaleString('en-IN')}
                        </span>
                      </div>
                      
                      <button
                        onClick={() => {
                          const item: LineItem = {
                            product_name: acc.name || acc.required_product?.name,
                            technical_description: acc.technical_description || acc.required_product?.description_template || acc.name,
                            hsn_sac: acc.hsn || acc.required_product?.hsn || '8471',
                            qty: acc.qty || 1,
                            unit: acc.unit || 'Nos',
                            unit_rate: acc.unit_rate || acc.required_product?.price || 0.0,
                            gst_percentage: acc.gst_percentage || acc.required_product?.gst || 18.0
                          };
                          addLineItem(item);
                        }}
                        className="bg-blue-600 hover:bg-blue-500 text-white p-1 rounded transition active:scale-90 flex items-center justify-center shrink-0"
                        title="Add Recommended Accessory"
                      >
                        <Plus className="w-3 h-3" />
                      </button>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-[10px] text-slate-600 italic py-4 bg-slate-950/20 border border-dashed border-slate-850 rounded-xl text-center flex-1 flex items-center justify-center">
                  No dependency relations registered for this product model.
                </div>
              )}
            </div>

          </div>
        )}

      </div>
    </div>
  );
};
