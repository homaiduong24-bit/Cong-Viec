
import React, { useState, useMemo } from 'react';
import { Product, ChannelType, CHANNELS, CategoryMap } from '../types';
import { Search, Plus, Image as ImageIcon, Edit2, Trash2, CalendarPlus, X, Tag, Folder, ChevronRight, ChevronDown, LayoutGrid, Package, Clock, Pencil, Check } from 'lucide-react';

interface InventoryViewProps {
  products: Product[];
  categories: CategoryMap;
  onAddProduct: (product: Product) => void;
  onUpdateProduct: (product: Product) => void;
  onDeleteProduct: (id: string) => void;
  onCopyToSchedule: (product: Product) => void;
  onAddSubCategory: (channel: ChannelType, sub: string) => void;
  onRenameSubCategory: (channel: ChannelType, oldName: string, newName: string) => void;
}

const InventoryView: React.FC<InventoryViewProps> = ({ 
  products, 
  categories,
  onAddProduct, 
  onUpdateProduct, 
  onDeleteProduct,
  onCopyToSchedule,
  onAddSubCategory,
  onRenameSubCategory
}) => {
  // State for Layout & Filter
  const [searchTerm, setSearchTerm] = useState('');
  const [expandedNodes, setExpandedNodes] = useState<Set<string>>(new Set(Object.keys(CHANNELS)));
  const [selectedNode, setSelectedNode] = useState<{ type: 'root' | 'sub' | 'all', id: string, parent?: string }>({ type: 'all', id: 'all' });

  // State for Modals
  const [isProductModalOpen, setIsProductModalOpen] = useState(false);
  const [isDetailModalOpen, setIsDetailModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [viewingProduct, setViewingProduct] = useState<Product | null>(null);

  // State for Category Actions (Add/Rename Modal)
  const [categoryAction, setCategoryAction] = useState<{
      type: 'add' | 'rename';
      channel: ChannelType;
      targetName?: string; // Old name for rename
  } | null>(null);
  const [categoryActionValue, setCategoryActionValue] = useState('');

  // Form State
  const [name, setName] = useState('');
  const [desc, setDesc] = useState('');
  const [category, setCategory] = useState<ChannelType>('Gia dụng');
  const [subCategory, setSubCategory] = useState('');
  const [tags, setTags] = useState('');
  const [imagePreview, setImagePreview] = useState<string | null>(null);

  // --- Helpers ---
  const toggleNode = (nodeId: string) => {
    const newExpanded = new Set(expandedNodes);
    if (newExpanded.has(nodeId)) {
      newExpanded.delete(nodeId);
    } else {
      newExpanded.add(nodeId);
    }
    setExpandedNodes(newExpanded);
  };

  const getDaysDiff = (dateStr?: string): number => {
    if (!dateStr) return 0;
    const past = new Date(dateStr);
    const now = new Date();
    const diffTime = Math.abs(now.getTime() - past.getTime());
    return Math.ceil(diffTime / (1000 * 60 * 60 * 24)); 
  };

  const filteredProducts = useMemo(() => {
    return products.filter(p => {
      // 1. Text Search
      const term = searchTerm.toLowerCase();
      const matchesSearch = !term || (
        p.name.toLowerCase().includes(term) ||
        p.description.toLowerCase().includes(term) ||
        p.tags.some(tag => tag.toLowerCase().includes(term))
      );

      if (!matchesSearch) return false;

      // 2. Category Filter
      if (selectedNode.type === 'all') return true;
      if (selectedNode.type === 'root') return p.channel === selectedNode.id;
      if (selectedNode.type === 'sub') return p.channel === selectedNode.parent && p.subCategory === selectedNode.id;
      
      return true;
    });
  }, [products, searchTerm, selectedNode]);

  // --- Handlers ---
  const handleOpenProductModal = (product?: Product) => {
    if (product) {
      setEditingProduct(product);
      setName(product.name);
      setDesc(product.description);
      setCategory(product.channel);
      setSubCategory(product.subCategory || '');
      setTags(product.tags.join(', '));
      setImagePreview(product.image || null);
    } else {
      setEditingProduct(null);
      setName('');
      setDesc('');
      if (selectedNode.type === 'root' && Object.keys(CHANNELS).includes(selectedNode.id)) {
          setCategory(selectedNode.id as ChannelType);
      } else if (selectedNode.type === 'sub' && selectedNode.parent) {
          setCategory(selectedNode.parent as ChannelType);
          setSubCategory(selectedNode.id);
      } else {
          setCategory('Gia dụng');
      }
      if (selectedNode.type !== 'sub') setSubCategory('');
      
      setTags('');
      setImagePreview(null);
    }
    setIsProductModalOpen(true);
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setImagePreview(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleProductSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const tagArray = tags.split(',').map(t => t.trim()).filter(t => t !== '');
    const productId = editingProduct ? editingProduct.id : crypto.randomUUID();

    const productData: Product = {
      id: productId,
      name,
      description: desc,
      channel: category,
      subCategory: subCategory,
      tags: tagArray,
      image: imagePreview || undefined,
      createdAt: editingProduct ? editingProduct.createdAt : new Date().toISOString(), 
      lastScheduledAt: editingProduct ? editingProduct.lastScheduledAt : undefined
    };

    if (editingProduct) {
      onUpdateProduct(productData);
      if (viewingProduct?.id === editingProduct.id) {
          setViewingProduct(productData);
      }
    } else {
      onAddProduct(productData);
    }
    setIsProductModalOpen(false);
  };

  // --- Category Action Handlers (REPLACED WINDOW.PROMPT) ---
  const handleOpenAddCategory = (channel: ChannelType, e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setCategoryAction({ type: 'add', channel });
    setCategoryActionValue('');
  };

  const handleOpenRenameCategory = (channel: ChannelType, oldName: string, e: React.MouseEvent) => {
      e.preventDefault();
      e.stopPropagation();
      setCategoryAction({ type: 'rename', channel, targetName: oldName });
      setCategoryActionValue(oldName);
  };

  const handleSubmitCategoryAction = (e: React.FormEvent) => {
      e.preventDefault();
      if (!categoryAction) return;

      const val = categoryActionValue.trim();
      if (!val) {
          alert("Tên danh mục không được để trống");
          return;
      }

      if (categoryAction.type === 'add') {
          onAddSubCategory(categoryAction.channel, val);
          setExpandedNodes(prev => new Set([...prev, categoryAction.channel])); // Auto expand
      } else if (categoryAction.type === 'rename' && categoryAction.targetName) {
          if (val !== categoryAction.targetName) {
              onRenameSubCategory(categoryAction.channel, categoryAction.targetName, val);
              // Update selection if needed
              if (selectedNode.type === 'sub' && selectedNode.id === categoryAction.targetName) {
                  setSelectedNode({ ...selectedNode, id: val });
              }
          }
      }
      setCategoryAction(null);
  };

  const handleQuickDelete = (e: React.MouseEvent, id: string) => {
    e.preventDefault();
    e.stopPropagation();
    onDeleteProduct(id);
  };

  const handleViewDetail = (product: Product) => {
    setViewingProduct(product);
    setIsDetailModalOpen(true);
  };

  const handleDeleteFromModal = () => {
    if (!viewingProduct) return;
    const idToDelete = viewingProduct.id;
    setIsDetailModalOpen(false);
    setViewingProduct(null);
    onDeleteProduct(idToDelete);
  };

  const handleQuickAddSubFromModal = (e: React.MouseEvent) => {
      e.preventDefault();
      // Use fallback prompt here just for the internal modal or better yet, skip it for now to keep things simple
      // or implement a small inline toggle. Let's keep prompt for this minor feature for now as it's secondary.
      const name = window.prompt(`Thêm danh mục con mới cho "${category}":`);
      if (name && name.trim()) {
          onAddSubCategory(category, name.trim());
          setSubCategory(name.trim()); // Auto select
      }
  };

  return (
    <div className="h-full flex flex-col bg-gray-50 dark:bg-gray-900 overflow-hidden">
      {/* Top Bar */}
      <div className="bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 px-4 py-3 flex items-center justify-between shrink-0">
        <h2 className="text-xl font-bold flex items-center gap-2 text-gray-800 dark:text-white">
           <Package className="text-blue-600" /> 
           Kho sản phẩm
        </h2>
        
        <div className="flex gap-2 w-full max-w-md ml-4">
            <div className="relative flex-1">
                <Search className="absolute left-3 top-2.5 text-gray-400" size={16} />
                <input 
                    type="text" 
                    placeholder="Tìm sản phẩm..." 
                    value={searchTerm}
                    onChange={e => setSearchTerm(e.target.value)}
                    className="w-full pl-9 pr-4 py-2 text-sm rounded-lg border border-gray-200 dark:border-gray-600 bg-gray-100 dark:bg-gray-700 focus:bg-white dark:focus:bg-gray-800 focus:ring-2 focus:ring-blue-500 outline-none transition-all"
                />
            </div>
            <button 
                onClick={() => handleOpenProductModal()}
                className="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm font-semibold transition-colors shadow-sm"
            >
                <Plus size={16} />
                <span className="hidden sm:inline">Nhập mới</span>
            </button>
        </div>
      </div>

      <div className="flex-1 flex overflow-hidden">
        {/* LEFT SIDEBAR - CATEGORY TREE */}
        <div className="w-64 bg-white dark:bg-gray-800 border-r border-gray-200 dark:border-gray-700 flex flex-col shrink-0 overflow-y-auto custom-scrollbar relative">
            <div className="p-2 space-y-1 pb-20"> {/* pb-20 for extra scroll space */}
                {/* All Products Node */}
                <div 
                    onClick={() => setSelectedNode({ type: 'all', id: 'all' })}
                    className={`flex items-center gap-2 px-3 py-2 rounded-lg cursor-pointer text-sm font-medium transition-colors ${
                        selectedNode.type === 'all' 
                            ? 'bg-blue-50 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300' 
                            : 'text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700'
                    }`}
                >
                    <LayoutGrid size={16} />
                    <span>Tất cả sản phẩm</span>
                </div>

                {/* Categories */}
                {Object.keys(CHANNELS).map((channel) => {
                    const isExpanded = expandedNodes.has(channel);
                    const isSelected = selectedNode.type === 'root' && selectedNode.id === channel;
                    const subCats = categories[channel as ChannelType] || [];
                    const channelColor = CHANNELS[channel as ChannelType].color.split(' ')[0].replace('text-', '');

                    return (
                        <div key={channel} className="mb-1">
                            {/* ROOT CATEGORY ROW */}
                            <div className={`group/row flex items-center justify-between rounded-lg transition-colors overflow-hidden relative ${
                                isSelected 
                                    ? 'bg-gray-100 dark:bg-gray-700' 
                                    : 'hover:bg-gray-50 dark:hover:bg-gray-700/50'
                            }`}>
                                {/* CLICK AREA (Left) */}
                                <div 
                                    className="flex-1 flex items-center gap-2 px-3 py-2 cursor-pointer z-10"
                                    onClick={() => setSelectedNode({ type: 'root', id: channel })}
                                >
                                    <button 
                                        onClick={(e) => { e.stopPropagation(); toggleNode(channel); }}
                                        className="p-1 hover:bg-gray-200 dark:hover:bg-gray-600 rounded text-gray-500 cursor-pointer"
                                    >
                                        {isExpanded ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
                                    </button>
                                    <Folder size={16} className={`text-${channelColor}-500 shrink-0`} fill={isExpanded ? "currentColor" : "none"} />
                                    <span className="text-sm font-medium text-gray-800 dark:text-gray-200 truncate select-none">{channel}</span>
                                </div>
                                
                                {/* ACTION AREA (Right) - Explicit Z-Index & Pointer Events */}
                                <div className="relative z-20 pr-2 pl-1 py-1 shrink-0 pointer-events-auto">
                                    <button 
                                        onClick={(e) => handleOpenAddCategory(channel as ChannelType, e)}
                                        className="p-1.5 text-gray-500 hover:text-white hover:bg-blue-600 rounded-md transition-all cursor-pointer bg-white/50 dark:bg-gray-800/50 shadow-sm border border-gray-100 dark:border-gray-600"
                                        title="Thêm danh mục con"
                                    >
                                        <Plus size={16} />
                                    </button>
                                </div>
                            </div>

                            {/* SUB-CATEGORIES LIST */}
                            {isExpanded && (
                                <div className="ml-4 pl-3 border-l-2 border-gray-100 dark:border-gray-700 space-y-0.5 mt-1 mb-1 animate-in slide-in-from-top-1 duration-200">
                                    {subCats.map(sub => (
                                        <div key={sub} className={`group/sub flex items-center justify-between rounded-lg text-sm transition-colors overflow-hidden relative ${
                                            selectedNode.type === 'sub' && selectedNode.id === sub && selectedNode.parent === channel
                                                ? 'bg-blue-50 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300'
                                                : 'text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700'
                                        }`}>
                                            {/* CLICK AREA (Left) */}
                                            <div 
                                                className="flex-1 flex items-center gap-2 px-3 py-1.5 cursor-pointer z-10"
                                                onClick={() => setSelectedNode({ type: 'sub', id: sub, parent: channel })}
                                            >
                                                <span className="w-1.5 h-1.5 rounded-full bg-current opacity-50 shrink-0"></span>
                                                <span className="truncate select-none">{sub}</span>
                                            </div>
                                            
                                            {/* ACTION AREA (Right) - Explicit Z-Index & Pointer Events */}
                                            <div className="relative z-20 pr-2 pl-1 py-1 shrink-0 pointer-events-auto">
                                                <button
                                                    onClick={(e) => handleOpenRenameCategory(channel as ChannelType, sub, e)}
                                                    className="p-1.5 text-gray-400 hover:text-white hover:bg-blue-500 rounded-md transition-all cursor-pointer"
                                                    title="Đổi tên danh mục"
                                                >
                                                    <Pencil size={12} />
                                                </button>
                                            </div>
                                        </div>
                                    ))}
                                    {subCats.length === 0 && (
                                        <div className="px-3 py-1 text-xs text-gray-400 italic">Trống</div>
                                    )}
                                </div>
                            )}
                        </div>
                    );
                })}
            </div>
        </div>

        {/* RIGHT CONTENT - PRODUCTS GRID */}
        <div className="flex-1 overflow-y-auto p-4 lg:p-6 bg-gray-50 dark:bg-gray-900">
            <div className="mb-4 flex items-center gap-2 text-sm text-gray-500 dark:text-gray-400">
                <span className="hover:underline cursor-pointer" onClick={() => setSelectedNode({type: 'all', id: 'all'})}>Kho</span>
                <ChevronRight size={14} />
                {selectedNode.type === 'all' && <span className="font-semibold text-gray-800 dark:text-gray-200">Tất cả</span>}
                {selectedNode.type === 'root' && <span className="font-semibold text-gray-800 dark:text-gray-200">{selectedNode.id}</span>}
                {selectedNode.type === 'sub' && (
                    <>
                        <span className="hover:underline cursor-pointer" onClick={() => setSelectedNode({type: 'root', id: selectedNode.parent!})}>{selectedNode.parent}</span>
                        <ChevronRight size={14} />
                        <span className="font-semibold text-gray-800 dark:text-gray-200">{selectedNode.id}</span>
                    </>
                )}
            </div>

            {filteredProducts.length === 0 ? (
                <div className="h-64 flex flex-col items-center justify-center text-gray-400 border-2 border-dashed border-gray-200 dark:border-gray-700 rounded-2xl">
                    <Package size={48} className="mb-3 opacity-50" />
                    <p>Không tìm thấy sản phẩm nào</p>
                </div>
            ) : (
                <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                    {filteredProducts.map(prod => {
                        const daysPending = getDaysDiff(prod.lastScheduledAt || prod.createdAt);
                        const isStale = daysPending > 7;

                        return (
                            <div 
                                key={prod.id} 
                                onClick={() => handleViewDetail(prod)}
                                className={`group bg-white dark:bg-gray-800 rounded-xl border shadow-sm hover:shadow-lg hover:-translate-y-1 transition-all cursor-pointer overflow-hidden flex flex-col relative
                                    ${isStale ? 'border-orange-200 dark:border-orange-900/30' : 'border-gray-200 dark:border-gray-700'}
                                `}
                            >
                                <div className="absolute top-2 right-2 z-50 flex gap-2">
                                     <button
                                        onClick={(e) => handleQuickDelete(e, prod.id)}
                                        onMouseDown={(e) => e.stopPropagation()}
                                        className="bg-white/90 dark:bg-black/60 text-gray-500 hover:text-red-600 p-2 rounded-full shadow-sm backdrop-blur-sm transition-colors cursor-pointer"
                                        title="Xóa nhanh"
                                     >
                                         <Trash2 size={14} />
                                     </button>

                                    {isStale && (
                                        <div className="bg-orange-100 text-orange-700 text-[10px] font-bold px-2 py-0.5 rounded-full flex items-center gap-1 shadow-sm h-8 pointer-events-none">
                                            <Clock size={10} />
                                            <span>{daysPending}d</span>
                                        </div>
                                    )}
                                </div>

                                <div className="aspect-square bg-gray-100 dark:bg-gray-700 relative overflow-hidden">
                                    {prod.image ? (
                                        <img src={prod.image} alt={prod.name} className="w-full h-full object-cover" />
                                    ) : (
                                        <div className="w-full h-full flex items-center justify-center text-gray-300 dark:text-gray-600">
                                            <ImageIcon size={32} />
                                        </div>
                                    )}
                                    <div className="absolute inset-0 bg-black/0 group-hover:bg-black/10 transition-colors pointer-events-none" />
                                </div>
                                
                                <div className="p-3 flex-1 flex flex-col">
                                    <h3 className="text-sm font-semibold text-gray-800 dark:text-white line-clamp-2 mb-1 leading-tight" title={prod.name}>
                                        {prod.name}
                                    </h3>
                                    
                                    <div className="mt-auto pt-2 flex items-center justify-between">
                                        <div className="flex items-center gap-1">
                                            <div className={`w-2 h-2 rounded-full ${CHANNELS[prod.channel].bg.replace('bg-', 'bg-').replace('100', '500')}`}></div>
                                            <span className="text-[10px] text-gray-500 dark:text-gray-400 truncate max-w-[80px]">
                                                {prod.subCategory || prod.channel}
                                            </span>
                                        </div>
                                        <div className={`w-1.5 h-1.5 rounded-full ${isStale ? 'bg-orange-500 animate-pulse' : 'bg-green-500'}`} title={isStale ? 'Cần xử lý' : 'Mới'}></div>
                                    </div>
                                </div>
                            </div>
                        );
                    })}
                </div>
            )}
        </div>
      </div>

      {/* CATEGORY ACTION MODAL (Replaces window.prompt) */}
      {categoryAction && (
          <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/50 backdrop-blur-sm p-4 animate-in fade-in duration-200">
              <div className="bg-white dark:bg-gray-800 rounded-xl w-full max-w-sm shadow-2xl p-6">
                  <h3 className="text-lg font-bold text-gray-800 dark:text-white mb-2">
                      {categoryAction.type === 'add' ? 'Thêm nhóm con mới' : 'Đổi tên nhóm'}
                  </h3>
                  <p className="text-sm text-gray-500 dark:text-gray-400 mb-4">
                      {categoryAction.type === 'add' 
                          ? `Thêm vào nhóm cha: ${categoryAction.channel}`
                          : `Đổi tên: ${categoryAction.targetName}`
                      }
                  </p>
                  
                  <form onSubmit={handleSubmitCategoryAction}>
                      <input 
                          autoFocus
                          type="text"
                          value={categoryActionValue}
                          onChange={(e) => setCategoryActionValue(e.target.value)}
                          placeholder="Nhập tên..."
                          className="w-full px-3 py-2 rounded-lg border border-gray-200 dark:border-gray-600 bg-gray-50 dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 outline-none mb-4 font-medium"
                      />
                      <div className="flex gap-3">
                          <button 
                              type="button" 
                              onClick={() => setCategoryAction(null)}
                              className="flex-1 py-2 text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors font-medium text-sm"
                          >
                              Hủy
                          </button>
                          <button 
                              type="submit"
                              className="flex-1 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-bold text-sm transition-colors"
                          >
                              {categoryAction.type === 'add' ? 'Thêm' : 'Lưu'}
                          </button>
                      </div>
                  </form>
              </div>
          </div>
      )}

      {isDetailModalOpen && viewingProduct && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 animate-in fade-in duration-200">
            <div className="bg-white dark:bg-gray-800 rounded-2xl w-full max-w-2xl shadow-2xl overflow-hidden flex flex-col md:flex-row max-h-[90vh]">
                <div className="w-full md:w-1/2 bg-gray-100 dark:bg-gray-900 relative flex items-center justify-center min-h-[300px]">
                    {viewingProduct.image ? (
                        <img src={viewingProduct.image} alt={viewingProduct.name} className="w-full h-full object-contain max-h-[500px]" />
                    ) : (
                        <ImageIcon size={64} className="text-gray-300 dark:text-gray-700" />
                    )}
                    <button 
                        onClick={() => setIsDetailModalOpen(false)}
                        className="absolute top-4 left-4 p-2 bg-black/20 hover:bg-black/40 text-white rounded-full backdrop-blur-md md:hidden"
                    >
                        <X size={20} />
                    </button>
                </div>

                <div className="w-full md:w-1/2 p-6 flex flex-col overflow-y-auto">
                    <div className="flex justify-between items-start mb-4">
                        <div>
                            <span className={`px-2 py-1 rounded-md text-xs font-bold uppercase ${CHANNELS[viewingProduct.channel].bg} ${CHANNELS[viewingProduct.channel].color}`}>
                                {viewingProduct.channel}
                            </span>
                            {viewingProduct.subCategory && (
                                <span className="ml-2 text-sm text-gray-500 font-medium">
                                    &rsaquo; {viewingProduct.subCategory}
                                </span>
                            )}
                        </div>
                        <button 
                            onClick={() => setIsDetailModalOpen(false)}
                            className="hidden md:block text-gray-400 hover:text-gray-600 dark:hover:text-gray-200"
                        >
                            <X size={24} />
                        </button>
                    </div>

                    <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-3 leading-snug">
                        {viewingProduct.name}
                    </h2>

                    <div className="flex items-center gap-2 mb-4 text-xs text-gray-500 dark:text-gray-400">
                        <Clock size={14} />
                        <span>Tồn kho: <b>{getDaysDiff(viewingProduct.lastScheduledAt || viewingProduct.createdAt)}</b> ngày</span>
                    </div>

                    <div className="prose dark:prose-invert text-sm text-gray-600 dark:text-gray-300 mb-6">
                        <p>{viewingProduct.description}</p>
                    </div>

                    <div className="flex flex-wrap gap-2 mb-8">
                        {viewingProduct.tags.map(tag => (
                            <span key={tag} className="px-2 py-1 bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300 text-xs rounded-md">
                                #{tag}
                            </span>
                        ))}
                    </div>

                    <div className="mt-auto space-y-3">
                        <button 
                            onClick={() => {
                                setIsDetailModalOpen(false);
                                onCopyToSchedule(viewingProduct);
                            }}
                            className="w-full py-3 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl shadow-lg shadow-blue-200 dark:shadow-none flex items-center justify-center gap-2 transition-all"
                        >
                            <CalendarPlus size={20} />
                            Đưa vào lịch làm việc
                        </button>
                        
                        <div className="grid grid-cols-2 gap-3">
                            <button 
                                onClick={() => {
                                    handleOpenProductModal(viewingProduct);
                                }}
                                className="py-2.5 border border-gray-200 dark:border-gray-600 text-gray-700 dark:text-gray-300 font-medium rounded-xl hover:bg-gray-50 dark:hover:bg-gray-700 flex items-center justify-center gap-2 transition-colors"
                            >
                                <Edit2 size={16} /> Chỉnh sửa
                            </button>
                            <button 
                                onClick={handleDeleteFromModal}
                                className="py-2.5 border border-red-100 dark:border-red-900/30 text-red-600 dark:text-red-400 font-medium rounded-xl hover:bg-red-50 dark:hover:bg-red-900/20 flex items-center justify-center gap-2 transition-colors"
                            >
                                <Trash2 size={16} /> Xóa
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        </div>
      )}

      {isProductModalOpen && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="bg-white dark:bg-gray-800 rounded-2xl w-full max-w-lg shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
            <div className="px-6 py-4 border-b border-gray-100 dark:border-gray-700 flex justify-between items-center">
              <h2 className="text-lg font-bold text-gray-800 dark:text-white">
                {editingProduct ? 'Cập nhật sản phẩm' : 'Nhập kho sản phẩm'}
              </h2>
              <button onClick={() => setIsProductModalOpen(false)} className="text-gray-500 hover:text-gray-700 dark:hover:text-gray-300">
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleProductSubmit} className="p-6 overflow-y-auto space-y-4">
              <div className="flex gap-4">
                  <label className="w-24 h-24 shrink-0 border-2 border-dashed border-gray-300 dark:border-gray-600 rounded-xl cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-700 flex flex-col items-center justify-center text-gray-400 relative overflow-hidden transition-colors">
                    {imagePreview ? (
                        <img src={imagePreview} alt="Preview" className="w-full h-full object-cover" />
                    ) : (
                        <ImageIcon size={24} />
                    )}
                    <input type="file" accept="image/*" className="hidden" onChange={handleImageUpload} />
                    <div className="absolute bottom-0 w-full bg-black/50 text-white text-[10px] text-center py-0.5">Upload</div>
                  </label>
                  <div className="flex-1 space-y-3">
                      <div>
                        <input
                          type="text"
                          required
                          placeholder="Tên sản phẩm..."
                          value={name}
                          onChange={(e) => setName(e.target.value)}
                          className="w-full px-3 py-2 rounded-lg border border-gray-200 dark:border-gray-600 bg-gray-50 dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 outline-none font-semibold"
                        />
                      </div>
                      <div>
                         <textarea
                            rows={2}
                            placeholder="Mô tả ngắn gọn..."
                            value={desc}
                            onChange={(e) => setDesc(e.target.value)}
                            className="w-full px-3 py-2 rounded-lg border border-gray-200 dark:border-gray-600 bg-gray-50 dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 outline-none resize-none text-sm"
                         />
                      </div>
                  </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-gray-500 dark:text-gray-400 mb-1 uppercase">Danh mục chính</label>
                  <select
                    value={category}
                    onChange={(e) => {
                        setCategory(e.target.value as ChannelType);
                        setSubCategory(''); 
                    }}
                    className="w-full px-3 py-2 rounded-lg border border-gray-200 dark:border-gray-600 bg-gray-50 dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 outline-none text-sm"
                  >
                    {Object.keys(CHANNELS).map(c => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                </div>
                <div>
                    <label className="block text-xs font-bold text-gray-500 dark:text-gray-400 mb-1 uppercase">Danh mục con</label>
                    <div className="flex gap-2">
                        <div className="relative flex-1">
                            <select
                                value={subCategory}
                                onChange={(e) => setSubCategory(e.target.value)}
                                className="w-full px-3 py-2 rounded-lg border border-gray-200 dark:border-gray-600 bg-gray-50 dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 outline-none text-sm appearance-none"
                            >
                                <option value="">-- Chọn --</option>
                                {(categories[category] || []).map(sub => (
                                    <option key={sub} value={sub}>{sub}</option>
                                ))}
                            </select>
                            <ChevronDown className="absolute right-3 top-2.5 text-gray-400 pointer-events-none" size={14} />
                        </div>
                        <button
                            type="button"
                            onClick={handleQuickAddSubFromModal}
                            className="px-2.5 py-2 bg-gray-100 dark:bg-gray-700 hover:bg-gray-200 dark:hover:bg-gray-600 rounded-lg text-gray-600 dark:text-gray-300"
                            title="Thêm nhanh danh mục con"
                        >
                            <Plus size={16} />
                        </button>
                    </div>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-500 dark:text-gray-400 mb-1 uppercase">Tags</label>
                <div className="relative">
                    <Tag className="absolute left-3 top-2.5 text-gray-400" size={14} />
                    <input
                        type="text"
                        value={tags}
                        onChange={(e) => setTags(e.target.value)}
                        placeholder="VD: Hot, Trend, Giảm giá (cách nhau dấu phẩy)"
                        className="w-full pl-9 pr-3 py-2 rounded-lg border border-gray-200 dark:border-gray-600 bg-gray-50 dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 outline-none text-sm"
                    />
                </div>
              </div>

              <div className="pt-4 flex gap-3">
                 <button type="button" onClick={() => setIsProductModalOpen(false)} className="flex-1 py-2.5 text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-xl font-medium text-sm transition-colors">
                    Hủy bỏ
                 </button>
                 <button type="submit" className="flex-1 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-bold shadow-md shadow-blue-200 dark:shadow-none text-sm transition-colors">
                    {editingProduct ? 'Lưu thay đổi' : 'Lưu sản phẩm'}
                 </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default InventoryView;
