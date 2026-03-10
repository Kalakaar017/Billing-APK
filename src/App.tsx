/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo, useRef } from 'react';
import { 
  Plus, 
  Trash2, 
  Printer, 
  Download, 
  ShoppingBag, 
  User, 
  Search, 
  Image as ImageIcon, 
  MessageSquare, 
  X,
  Send,
  Loader2,
  Sparkles,
  ChevronRight,
  Store
} from 'lucide-react';
import { format } from 'date-fns';
import Markdown from 'react-markdown';
import { cn, type Product, type BillItem, type Customer, CLOTHING_CATEGORIES, GST_RATES } from './types';
import { generateDesignImage, chatWithAssistant } from './services/ai';

// Mock Inventory
const INITIAL_PRODUCTS: Product[] = [
  { id: '1', name: 'Silk Banarasi Saree', price: 4500, category: 'Saree', hsnCode: '6204' },
  { id: '2', name: 'Cotton Kurta - Men', price: 850, category: 'Kurta', hsnCode: '6205' },
  { id: '3', name: 'Designer Lehenga Choli', price: 12000, category: 'Lehenga', hsnCode: '6204' },
  { id: '4', name: 'Linen Shirt - White', price: 1200, category: 'Shirt', hsnCode: '6205' },
  { id: '5', name: 'Embroidered Sherwani', price: 15000, category: 'Sherwani', hsnCode: '6203' },
];

export default function App() {
  const [items, setItems] = useState<BillItem[]>([]);
  const [customer, setCustomer] = useState<Customer>({ name: '', phone: '', address: '' });
  const [searchQuery, setSearchQuery] = useState('');
  const [isChatOpen, setIsChatOpen] = useState(false);
  const [isImageGenOpen, setIsImageGenOpen] = useState(false);
  
  // AI States
  const [chatInput, setChatInput] = useState('');
  const [chatMessages, setChatMessages] = useState<{ role: 'user' | 'assistant', content: string }[]>([]);
  const [isChatLoading, setIsChatLoading] = useState(false);
  
  const [imagePrompt, setImagePrompt] = useState('');
  const [imageSize, setImageSize] = useState<"1K" | "2K" | "4K">("1K");
  const [generatedImage, setGeneratedImage] = useState<string | null>(null);
  const [isImageLoading, setIsImageLoading] = useState(false);

  const billRef = useRef<HTMLDivElement>(null);

  const filteredProducts = INITIAL_PRODUCTS.filter(p => 
    p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    p.category.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const addItem = (product: Product) => {
    setItems(prev => {
      const existing = prev.find(item => item.id === product.id);
      if (existing) {
        return prev.map(item => 
          item.id === product.id ? { ...item, quantity: item.quantity + 1 } : item
        );
      }
      return [...prev, { ...product, quantity: 1 }];
    });
  };

  const removeItem = (id: string) => {
    setItems(prev => prev.filter(item => item.id !== id));
  };

  const updateQuantity = (id: string, delta: number) => {
    setItems(prev => prev.map(item => {
      if (item.id === id) {
        const newQty = Math.max(1, item.quantity + delta);
        return { ...item, quantity: newQty };
      }
      return item;
    }));
  };

  const totals = useMemo(() => {
    const subtotal = items.reduce((acc, item) => acc + (item.price * item.quantity), 0);
    // GST Logic: 5% if price < 1000, 12% if price >= 1000
    const gst = items.reduce((acc, item) => {
      const rate = item.price >= 1000 ? GST_RATES.CLOTHING_ABOVE_1000 : GST_RATES.CLOTHING_BELOW_1000;
      return acc + (item.price * item.quantity * rate / 100);
    }, 0);
    return { subtotal, gst, total: subtotal + gst };
  }, [items]);

  const handlePrint = () => {
    window.print();
  };

  const handleChat = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatInput.trim()) return;

    const userMsg = chatInput;
    setChatInput('');
    setChatMessages(prev => [...prev, { role: 'user', content: userMsg }]);
    setIsChatLoading(true);

    try {
      const response = await chatWithAssistant(userMsg, []);
      setChatMessages(prev => [...prev, { role: 'assistant', content: response || 'Sorry, I encountered an error.' }]);
    } catch (error) {
      console.error(error);
      setChatMessages(prev => [...prev, { role: 'assistant', content: 'Error connecting to assistant.' }]);
    } finally {
      setIsChatLoading(false);
    }
  };

  const handleGenerateImage = async () => {
    if (!imagePrompt.trim()) return;
    setIsImageLoading(true);
    setGeneratedImage(null);
    try {
      const url = await generateDesignImage(imagePrompt, imageSize);
      setGeneratedImage(url);
    } catch (error) {
      console.error(error);
      alert("Failed to generate image. Please try again.");
    } finally {
      setIsImageLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-zinc-50 flex flex-col md:flex-row">
      {/* Sidebar - Product Search & Selection */}
      <div className="w-full md:w-1/3 lg:w-1/4 bg-white border-r border-zinc-200 p-6 no-print overflow-y-auto max-h-screen">
        <div className="flex items-center gap-3 mb-8">
          <div className="p-2 bg-emerald-600 rounded-lg text-white">
            <Store size={24} />
          </div>
          <h1 className="text-2xl font-serif font-bold tracking-tight">Vastra</h1>
        </div>

        <div className="relative mb-6">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400" size={18} />
          <input 
            type="text"
            placeholder="Search products..."
            className="w-full pl-10 pr-4 py-2 bg-zinc-100 border-transparent rounded-xl focus:bg-white focus:ring-2 focus:ring-emerald-500 transition-all outline-none"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>

        <div className="space-y-4">
          <h2 className="text-xs font-semibold text-zinc-400 uppercase tracking-wider">Inventory</h2>
          <div className="grid gap-3">
            {filteredProducts.map(product => (
              <button
                key={product.id}
                onClick={() => addItem(product)}
                className="flex items-center justify-between p-3 rounded-xl border border-zinc-100 hover:border-emerald-200 hover:bg-emerald-50/50 transition-all group text-left"
              >
                <div>
                  <p className="font-medium text-zinc-800">{product.name}</p>
                  <p className="text-xs text-zinc-500">{product.category} • ₹{product.price}</p>
                </div>
                <Plus size={18} className="text-zinc-300 group-hover:text-emerald-600" />
              </button>
            ))}
          </div>
        </div>

        {/* AI Tools Shortcuts */}
        <div className="mt-12 space-y-3">
          <h2 className="text-xs font-semibold text-zinc-400 uppercase tracking-wider">AI Studio Tools</h2>
          <button 
            onClick={() => setIsImageGenOpen(true)}
            className="w-full flex items-center gap-3 p-3 rounded-xl bg-zinc-900 text-white hover:bg-zinc-800 transition-all shadow-lg shadow-zinc-200"
          >
            <ImageIcon size={18} />
            <span className="text-sm font-medium">Design Generator</span>
            <Sparkles size={14} className="ml-auto text-emerald-400" />
          </button>
          <button 
            onClick={() => setIsChatOpen(true)}
            className="w-full flex items-center gap-3 p-3 rounded-xl border border-zinc-200 hover:bg-zinc-50 transition-all"
          >
            <MessageSquare size={18} />
            <span className="text-sm font-medium">Retail Assistant</span>
          </button>
        </div>
      </div>

      {/* Main Content - Bill Editor */}
      <div className="flex-1 p-4 md:p-8 overflow-y-auto bg-zinc-50">
        <div className="max-w-4xl mx-auto space-y-6">
          
          {/* Customer Info Card */}
          <div className="bg-white p-6 rounded-2xl border border-zinc-200 no-print">
            <div className="flex items-center gap-2 mb-4 text-zinc-400">
              <User size={18} />
              <span className="text-sm font-medium uppercase tracking-wider">Customer Details</span>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <input 
                type="text" 
                placeholder="Name" 
                className="px-4 py-2 rounded-lg border border-zinc-200 focus:ring-2 focus:ring-emerald-500 outline-none"
                value={customer.name}
                onChange={e => setCustomer({...customer, name: e.target.value})}
              />
              <input 
                type="text" 
                placeholder="Phone" 
                className="px-4 py-2 rounded-lg border border-zinc-200 focus:ring-2 focus:ring-emerald-500 outline-none"
                value={customer.phone}
                onChange={e => setCustomer({...customer, phone: e.target.value})}
              />
              <input 
                type="text" 
                placeholder="Address" 
                className="px-4 py-2 rounded-lg border border-zinc-200 focus:ring-2 focus:ring-emerald-500 outline-none"
                value={customer.address}
                onChange={e => setCustomer({...customer, address: e.target.value})}
              />
            </div>
          </div>

          {/* Bill Preview */}
          <div ref={billRef} className="bill-paper mx-auto p-12 flex flex-col">
            {/* Bill Header */}
            <div className="flex justify-between items-start mb-12 border-b-2 border-zinc-900 pb-8">
              <div>
                <h2 className="text-4xl font-serif font-bold text-zinc-900">VASTRA</h2>
                <p className="text-zinc-500 text-sm mt-1">Premium Indian Ethnic Wear</p>
                <p className="text-zinc-400 text-xs mt-4">123, Fashion Street, Mumbai, MH - 400001</p>
                <p className="text-zinc-400 text-xs">GSTIN: 27AAACV1234A1Z5</p>
              </div>
              <div className="text-right">
                <h3 className="text-xl font-bold text-zinc-900">INVOICE</h3>
                <p className="text-zinc-500 text-sm">#INV-{Math.floor(Math.random() * 10000)}</p>
                <p className="text-zinc-500 text-sm mt-2">{format(new Date(), 'dd MMM yyyy')}</p>
              </div>
            </div>

            {/* Bill Customer Info */}
            <div className="grid grid-cols-2 gap-8 mb-12">
              <div>
                <p className="text-xs font-bold text-zinc-400 uppercase tracking-widest mb-2">Bill To</p>
                <p className="font-bold text-zinc-900">{customer.name || 'Walk-in Customer'}</p>
                <p className="text-sm text-zinc-600">{customer.phone}</p>
                <p className="text-sm text-zinc-600">{customer.address}</p>
              </div>
            </div>

            {/* Bill Items Table */}
            <div className="flex-1">
              <table className="w-full text-left">
                <thead>
                  <tr className="border-b border-zinc-200 text-xs font-bold text-zinc-400 uppercase tracking-widest">
                    <th className="py-4">Item</th>
                    <th className="py-4 text-center">Qty</th>
                    <th className="py-4 text-right">Price</th>
                    <th className="py-4 text-right">Total</th>
                    <th className="py-4 text-right no-print"></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-100">
                  {items.map(item => (
                    <tr key={item.id} className="text-sm">
                      <td className="py-4">
                        <p className="font-bold text-zinc-900">{item.name}</p>
                        <p className="text-xs text-zinc-400">HSN: {item.hsnCode}</p>
                      </td>
                      <td className="py-4 text-center">
                        <div className="flex items-center justify-center gap-2 no-print">
                          <button onClick={() => updateQuantity(item.id, -1)} className="p-1 hover:bg-zinc-100 rounded">-</button>
                          <span>{item.quantity}</span>
                          <button onClick={() => updateQuantity(item.id, 1)} className="p-1 hover:bg-zinc-100 rounded">+</button>
                        </div>
                        <span className="print-only hidden">{item.quantity}</span>
                      </td>
                      <td className="py-4 text-right">₹{item.price.toLocaleString()}</td>
                      <td className="py-4 text-right font-bold">₹{(item.price * item.quantity).toLocaleString()}</td>
                      <td className="py-4 text-right no-print pl-4">
                        <button onClick={() => removeItem(item.id)} className="text-zinc-300 hover:text-red-500 transition-colors">
                          <Trash2 size={16} />
                        </button>
                      </td>
                    </tr>
                  ))}
                  {items.length === 0 && (
                    <tr>
                      <td colSpan={5} className="py-12 text-center text-zinc-400 italic">No items added to bill</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            {/* Bill Totals */}
            <div className="mt-12 pt-8 border-t-2 border-zinc-900">
              <div className="flex justify-end">
                <div className="w-64 space-y-3">
                  <div className="flex justify-between text-sm">
                    <span className="text-zinc-500">Subtotal</span>
                    <span className="font-medium">₹{totals.subtotal.toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-zinc-500">GST (Estimated)</span>
                    <span className="font-medium">₹{totals.gst.toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between text-xl font-bold pt-3 border-t border-zinc-100">
                    <span>Total</span>
                    <span className="text-emerald-700">₹{totals.total.toLocaleString()}</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Bill Footer */}
            <div className="mt-auto pt-12 text-center border-t border-zinc-100">
              <p className="text-xs text-zinc-400 uppercase tracking-widest font-bold mb-2">Thank you for shopping at Vastra</p>
              <p className="text-[10px] text-zinc-300">This is a computer generated invoice. No signature required.</p>
            </div>
          </div>

          {/* Actions Bar */}
          <div className="flex justify-center gap-4 no-print pb-12">
            <button 
              onClick={handlePrint}
              disabled={items.length === 0}
              className="flex items-center gap-2 px-8 py-3 bg-zinc-900 text-white rounded-2xl font-bold hover:bg-zinc-800 transition-all shadow-xl disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <Printer size={20} />
              Print Bill
            </button>
            <button 
              className="flex items-center gap-2 px-8 py-3 bg-white border border-zinc-200 text-zinc-900 rounded-2xl font-bold hover:bg-zinc-50 transition-all shadow-sm"
            >
              <Download size={20} />
              Save PDF
            </button>
          </div>
        </div>
      </div>

      {/* AI Chat Drawer */}
      {isChatOpen && (
        <div className="fixed inset-0 z-50 flex items-end justify-end p-4 md:p-8 pointer-events-none">
          <div className="w-full max-w-md h-[600px] bg-white rounded-3xl shadow-2xl border border-zinc-200 flex flex-col pointer-events-auto overflow-hidden animate-in slide-in-from-bottom-8 duration-300">
            <div className="p-4 bg-zinc-900 text-white flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-full bg-emerald-500 flex items-center justify-center">
                  <Sparkles size={16} />
                </div>
                <div>
                  <p className="text-sm font-bold">Vastra Assistant</p>
                  <p className="text-[10px] text-zinc-400">Powered by Gemini 3.1 Pro</p>
                </div>
              </div>
              <button onClick={() => setIsChatOpen(false)} className="p-2 hover:bg-white/10 rounded-full transition-colors">
                <X size={20} />
              </button>
            </div>
            
            <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-zinc-50">
              {chatMessages.length === 0 && (
                <div className="text-center py-12 px-8">
                  <div className="w-12 h-12 bg-white rounded-2xl shadow-sm flex items-center justify-center mx-auto mb-4 text-emerald-500">
                    <MessageSquare size={24} />
                  </div>
                  <p className="text-sm font-medium text-zinc-900">How can I help you today?</p>
                  <p className="text-xs text-zinc-500 mt-2">Ask about billing, inventory, or Indian fashion trends.</p>
                </div>
              )}
              {chatMessages.map((msg, i) => (
                <div key={i} className={cn(
                  "flex flex-col max-w-[85%]",
                  msg.role === 'user' ? "ml-auto items-end" : "mr-auto items-start"
                )}>
                  <div className={cn(
                    "p-3 rounded-2xl text-sm",
                    msg.role === 'user' ? "bg-emerald-600 text-white rounded-tr-none" : "bg-white border border-zinc-200 text-zinc-800 rounded-tl-none shadow-sm"
                  )}>
                    <Markdown>{msg.content}</Markdown>
                  </div>
                </div>
              ))}
              {isChatLoading && (
                <div className="flex items-center gap-2 text-zinc-400 text-xs italic">
                  <Loader2 size={12} className="animate-spin" />
                  Vastra is thinking...
                </div>
              )}
            </div>

            <form onSubmit={handleChat} className="p-4 border-t border-zinc-100 bg-white">
              <div className="flex gap-2">
                <input 
                  type="text"
                  placeholder="Type your message..."
                  className="flex-1 px-4 py-2 bg-zinc-100 border-transparent rounded-xl focus:bg-white focus:ring-2 focus:ring-emerald-500 outline-none text-sm transition-all"
                  value={chatInput}
                  onChange={e => setChatInput(e.target.value)}
                />
                <button 
                  type="submit"
                  disabled={isChatLoading || !chatInput.trim()}
                  className="p-2 bg-zinc-900 text-white rounded-xl hover:bg-zinc-800 transition-all disabled:opacity-50"
                >
                  <Send size={18} />
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* AI Image Gen Modal */}
      {isImageGenOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-zinc-900/40 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="w-full max-w-2xl bg-white rounded-3xl shadow-2xl overflow-hidden flex flex-col md:flex-row h-[500px] md:h-auto">
            <div className="flex-1 p-8 space-y-6">
              <div className="flex items-center justify-between">
                <h2 className="text-2xl font-serif font-bold">Design Generator</h2>
                <button onClick={() => setIsImageGenOpen(false)} className="md:hidden p-2"><X size={20} /></button>
              </div>
              <div className="space-y-4">
                <div>
                  <label className="text-xs font-bold text-zinc-400 uppercase tracking-widest mb-2 block">Prompt</label>
                  <textarea 
                    placeholder="Describe the clothing design (e.g., 'Modern floral silk saree in emerald green with gold border')"
                    className="w-full h-32 px-4 py-3 rounded-2xl bg-zinc-50 border border-zinc-200 focus:ring-2 focus:ring-emerald-500 outline-none text-sm resize-none transition-all"
                    value={imagePrompt}
                    onChange={e => setImagePrompt(e.target.value)}
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-zinc-400 uppercase tracking-widest mb-2 block">Resolution</label>
                  <div className="flex gap-2">
                    {(["1K", "2K", "4K"] as const).map(size => (
                      <button
                        key={size}
                        onClick={() => setImageSize(size)}
                        className={cn(
                          "flex-1 py-2 rounded-xl text-xs font-bold transition-all",
                          imageSize === size ? "bg-zinc-900 text-white" : "bg-zinc-100 text-zinc-500 hover:bg-zinc-200"
                        )}
                      >
                        {size}
                      </button>
                    ))}
                  </div>
                </div>
                <button 
                  onClick={handleGenerateImage}
                  disabled={isImageLoading || !imagePrompt.trim()}
                  className="w-full py-4 bg-emerald-600 text-white rounded-2xl font-bold hover:bg-emerald-700 transition-all shadow-lg shadow-emerald-100 flex items-center justify-center gap-2 disabled:opacity-50"
                >
                  {isImageLoading ? <Loader2 className="animate-spin" size={20} /> : <Sparkles size={20} />}
                  Generate Design
                </button>
              </div>
            </div>
            <div className="w-full md:w-1/2 bg-zinc-100 flex items-center justify-center relative group">
              {generatedImage ? (
                <>
                  <img 
                    src={generatedImage} 
                    alt="Generated Design" 
                    className="w-full h-full object-cover"
                    referrerPolicy="no-referrer"
                  />
                  <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-4">
                    <button className="p-3 bg-white rounded-full text-zinc-900 hover:scale-110 transition-transform">
                      <Download size={20} />
                    </button>
                  </div>
                </>
              ) : (
                <div className="text-center p-8">
                  <div className="w-16 h-16 bg-white rounded-3xl shadow-sm flex items-center justify-center mx-auto mb-4 text-zinc-300">
                    <ImageIcon size={32} />
                  </div>
                  <p className="text-sm font-medium text-zinc-400">Your design will appear here</p>
                </div>
              )}
              <button 
                onClick={() => setIsImageGenOpen(false)} 
                className="hidden md:block absolute top-4 right-4 p-2 bg-white/80 backdrop-blur-sm rounded-full text-zinc-900 hover:bg-white transition-colors"
              >
                <X size={20} />
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
