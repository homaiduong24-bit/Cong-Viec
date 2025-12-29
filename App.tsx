
import React, { useState, useEffect } from 'react';
import Sidebar from './components/Sidebar';
import CalendarView from './components/CalendarView';
import Dashboard from './components/Dashboard';
import TaskModal from './components/TaskModal';
import NotionSettings from './components/NotionSettings';
import NotesView from './components/NotesView';
import InventoryView from './components/InventoryView';
import AIPlannerModal from './components/AIPlannerModal';
import { Task, ViewMode, Product, CategoryMap, getVietnamDateString, getVietnamTimeString, ChannelType } from './types';
import { generateScheduleSuggestions } from './services/geminiService';

const App: React.FC = () => {
  const [currentView, setCurrentView] = useState<ViewMode>('calendar');
  const [isDark, setIsDark] = useState(false);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<CategoryMap>({
    'Gia dụng': ['Đồ nhà bếp', 'Thiết bị điện', 'Dụng cụ – Máy khoan', 'Đồ dọn dẹp', 'Khác'],
    'Đạo lý': ['Review sách', 'Câu chuyện đạo lý', 'Chủ đề cuộc sống'],
    'Sức khỏe': ['Dinh dưỡng', 'Thực phẩm chức năng', 'Đồ tập']
  });
  
  // Task Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedDate, setSelectedDate] = useState<string>('');
  const [selectedTime, setSelectedTime] = useState<string>('');
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [currentDate, setCurrentDate] = useState(new Date()); // Calendar view date
  
  // AI Modal States
  const [isAIModalOpen, setIsAIModalOpen] = useState(false);
  const [aiTargetDate, setAiTargetDate] = useState<string>('');
  const [isGenerating, setIsGenerating] = useState(false);

  // --- PERMISSION SYSTEM (SIMULATED) ---
  const checkPermissions = (action: 'read' | 'write' | 'delete' | 'update') => {
      const permissions = { read: true, write: true, delete: true, update: true };
      if (!permissions[action]) {
          console.error(`[ACCESS DENIED] Missing permission: ${action}`);
          throw new Error(`Permission denied: ${action}`);
      }
      return true;
  };

  // --- SYSTEM AUDIT & SELF-HEALING ---
  const runSystemAudit = (loadedProducts: Product[], loadedCategories: CategoryMap) => {
    console.group("=== BÁO CÁO KIỂM TRA HỆ THỐNG (SYSTEM AUDIT) ===");
    const report: string[] = [];
    let fixedProducts = [...loadedProducts];
    let fixedCategories = { ...loadedCategories };
    let hasDataFixes = false;

    // 1. Check Product Warehouse (products)
    if (fixedProducts.length > 999) {
        report.push("[INFO] Kho hàng > 999 item. Hệ thống hỗ trợ không giới hạn.");
    } else {
        report.push(`[CHECK] Số lượng sản phẩm: ${fixedProducts.length}. Không tìm thấy giới hạn maxItems.`);
    }

    fixedProducts = fixedProducts.map(p => {
        let pFixed = { ...p };
        let changed = false;
        if (!p.id) {
            pFixed.id = crypto.randomUUID();
            report.push(`[FIX] Schema Lỗi: Thiếu ID -> Đã cấp ID mới: ${pFixed.id}`);
            changed = true;
        }
        if (!Array.isArray(p.tags)) {
            pFixed.tags = [];
            report.push(`[FIX] Schema Lỗi: Tags sai định dạng -> Reset về [] cho: ${p.name}`);
            changed = true;
        }
        if (p.subCategory === undefined || p.subCategory === null) {
            pFixed.subCategory = '';
            report.push(`[FIX] Schema Lỗi: Thiếu subCategory -> Đã thêm field rỗng.`);
            changed = true;
        }
        if (changed) hasDataFixes = true;
        return pFixed;
    });

    // 2. Check Categories
    Object.keys(fixedCategories).forEach(key => {
        const channel = key as ChannelType;
        if (!Array.isArray(fixedCategories[channel])) {
            fixedCategories[channel] = [];
            report.push(`[FIX] Danh mục Lỗi: ${channel} không phải Array -> Reset.`);
            hasDataFixes = true;
        } else {
            const unique = [...new Set(fixedCategories[channel])];
            if (unique.length !== fixedCategories[channel].length) {
                fixedCategories[channel] = unique;
                report.push(`[FIX] Danh mục Lỗi: Trùng lặp trong ${channel} -> Đã gộp.`);
                hasDataFixes = true;
            }
        }
    });

    if (hasDataFixes) {
        report.push("=> KẾT LUẬN: Đã tìm thấy lỗi và tự động sửa chữa (Self-Healing).");
        setProducts(fixedProducts);
        setCategories(fixedCategories);
    } else {
        report.push("=> KẾT LUẬN: Hệ thống hoạt động bình thường. Schema chuẩn.");
    }
    report.forEach(line => console.log(line));
    console.groupEnd();
  };

  // Initialize
  useEffect(() => {
    if (localStorage.theme === 'dark' || (!('theme' in localStorage) && window.matchMedia('(prefers-color-scheme: dark)').matches)) {
      setIsDark(true);
      document.documentElement.classList.add('dark');
    } else {
      setIsDark(false);
      document.documentElement.classList.remove('dark');
    }

    const savedTasks = localStorage.getItem('creatorflow_tasks');
    if (savedTasks) {
      setTasks(JSON.parse(savedTasks));
    } else {
        const today = getVietnamDateString();
        const sampleTasks: Task[] = [
            { id: '1', title: 'Quay video review máy hút bụi', channel: 'Gia dụng', date: today, startTime: '09:00', duration: 90, isCompleted: false, priority: 'High', notionSynced: true, notes: 'Chuẩn bị kịch bản test lực hút.' },
        ];
        setTasks(sampleTasks);
    }

    let loadedProducts: Product[] = [];
    const savedProducts = localStorage.getItem('creatorflow_products');
    if (savedProducts) {
      try {
          loadedProducts = JSON.parse(savedProducts);
      } catch (e) {
          console.error("Failed to parse products", e);
          loadedProducts = [];
      }
    } else {
      const now = new Date().toISOString();
      loadedProducts = [
        { id: 'PROD-001', name: 'Nồi chiên không dầu Lock&Lock', description: 'Dung tích 5L, công nghệ nướng chân không', channel: 'Gia dụng', subCategory: 'Đồ nhà bếp', tags: ['BestSeller', 'Kitchen'], image: '', createdAt: now },
        { id: 'PROD-002', name: 'Sách: Quẳng gánh lo đi', description: 'Review sách hay về tư duy tích cực', channel: 'Đạo lý', subCategory: 'Review sách', tags: ['Books', 'Review'], image: '', createdAt: now },
      ];
    }
    setProducts(loadedProducts);

    let loadedCategories: CategoryMap = {
        'Gia dụng': ['Đồ nhà bếp', 'Thiết bị điện', 'Dụng cụ – Máy khoan', 'Đồ dọn dẹp', 'Khác'],
        'Đạo lý': ['Review sách', 'Câu chuyện đạo lý', 'Chủ đề cuộc sống'],
        'Sức khỏe': ['Dinh dưỡng', 'Thực phẩm chức năng', 'Đồ tập']
    };
    const savedCategories = localStorage.getItem('creatorflow_categories');
    if (savedCategories) {
      try {
        loadedCategories = JSON.parse(savedCategories);
      } catch (e) { console.error(e); }
    }
    setCategories(loadedCategories);
    runSystemAudit(loadedProducts, loadedCategories);
  }, []);

  useEffect(() => { localStorage.setItem('creatorflow_tasks', JSON.stringify(tasks)); }, [tasks]);
  useEffect(() => { localStorage.setItem('creatorflow_products', JSON.stringify(products)); }, [products]);
  useEffect(() => { localStorage.setItem('creatorflow_categories', JSON.stringify(categories)); }, [categories]);

  const toggleTheme = () => {
    if (isDark) {
      document.documentElement.classList.remove('dark');
      localStorage.theme = 'light';
      setIsDark(false);
    } else {
      document.documentElement.classList.add('dark');
      localStorage.theme = 'dark';
      setIsDark(true);
    }
  };

  // --- Task Handlers ---
  const handleTaskSave = (task: Task) => {
    checkPermissions('write');
    const exists = tasks.some(t => t.id === task.id);
    if (exists) {
      setTasks(tasks.map(t => t.id === task.id ? task : t));
    } else {
      setTasks([...tasks, task]);
    }
    if (task.productId) {
        const now = new Date().toISOString();
        setProducts(prev => prev.map(p => p.id === task.productId ? { ...p, lastScheduledAt: now } : p));
    }
    setEditingTask(null);
  };

  const handleTaskDelete = (taskId: string) => {
    try {
      checkPermissions('delete');
      if (!taskId) return;
      setTasks(tasks.filter(t => t.id !== taskId));
      setIsModalOpen(false);
      setEditingTask(null);
    } catch (error) { console.error(error); }
  };

  const handleSlotClick = (date: string, time: string) => {
    setSelectedDate(date);
    setSelectedTime(time);
    setEditingTask(null);
    setIsModalOpen(true);
  };

  const handleTaskClick = (task: Task) => {
    setEditingTask(task);
    setIsModalOpen(true);
  };

  const handleQuickAdd = () => {
    setSelectedDate(getVietnamDateString());
    setSelectedTime('09:00');
    setEditingTask(null);
    setIsModalOpen(true);
  };

  const toggleTaskComplete = (task: Task) => {
    checkPermissions('update');
    const updatedTask = { ...task, isCompleted: !task.isCompleted };
    setTasks(tasks.map(t => t.id === task.id ? updatedTask : t));
  };

  // --- Product Inventory Handlers ---
  const handleAddProduct = (product: Product) => {
    checkPermissions('write');
    const safeProduct = { 
        ...product, 
        id: product.id ? String(product.id).trim() : crypto.randomUUID(),
        createdAt: new Date().toISOString(),
        tags: Array.isArray(product.tags) ? product.tags : [],
        subCategory: product.subCategory || ''
    };
    setProducts(prev => [...prev, safeProduct]);
  };

  const handleUpdateProduct = (updatedProduct: Product) => {
    checkPermissions('update');
    setProducts(prev => prev.map(p => p.id === updatedProduct.id ? updatedProduct : p));
    setTasks(prevTasks => prevTasks.map(task => {
      if (task.productId === updatedProduct.id) {
        return { ...task, channel: updatedProduct.channel };
      }
      return task;
    }));
  };

  const handleDeleteProduct = (id: string) => {
    checkPermissions('delete');
    if (!id) { console.error("Delete Error: No ID"); return; }
    const targetId = String(id).trim();
    console.log(`[Root System] Deleting Product ID: "${targetId}"`);

    setProducts(prevProducts => {
        const remainingProducts = prevProducts.filter(p => String(p.id).trim() !== targetId);
        return [...remainingProducts];
    });
    
    setTasks(prevTasks => prevTasks.map(task => {
      if (task.productId && String(task.productId).trim() === targetId) {
        return {
          ...task,
          productId: undefined,
          title: task.title.includes('(Sản phẩm đã xóa)') ? task.title : `${task.title} (Sản phẩm đã xóa)`,
          notes: (task.notes || '') + '\n[SYSTEM ALERT]: Sản phẩm gốc đã bị xóa khỏi kho.'
        };
      }
      return task;
    }));
  };

  const handleAddSubCategory = (channel: ChannelType, newSub: string) => {
    checkPermissions('write');
    const trimmedSub = newSub.trim();
    if (!trimmedSub) return;

    setCategories(prev => {
        const currentSubs = [...(prev[channel] || [])]; // Create a copy array
        if (currentSubs.includes(trimmedSub)) {
            alert(`Danh mục "${trimmedSub}" đã tồn tại!`);
            return prev;
        }
        currentSubs.push(trimmedSub);
        
        // Return NEW object to force re-render
        return { ...prev, [channel]: currentSubs };
    });
    // Explicit Feedback for user
    setTimeout(() => alert(`✅ Đã thêm nhóm con: "${trimmedSub}" thành công!`), 100);
  };

  const handleRenameSubCategory = (channel: ChannelType, oldName: string, newName: string) => {
      checkPermissions('update');
      const trimmedNew = newName.trim();
      const trimmedOld = oldName.trim();

      if (!trimmedNew || trimmedOld === trimmedNew) return;
      
      console.log(`[App] Renaming subcategory "${trimmedOld}" to "${trimmedNew}" in ${channel}`);

      setCategories(prev => {
          const currentSubs = [...(prev[channel] || [])]; // Create copy
          
          if (!currentSubs.includes(trimmedOld)) {
              console.warn(`[App] Subcategory "${trimmedOld}" not found.`);
              return prev;
          }
          
          if (currentSubs.includes(trimmedNew)) {
              alert(`Lỗi: Tên danh mục "${trimmedNew}" đã tồn tại!`);
              return prev;
          }

          // Map to new array
          const newSubs = currentSubs.map(sub => sub === trimmedOld ? trimmedNew : sub);
          
          // Return NEW object
          return { ...prev, [channel]: newSubs };
      });

      // 2. Sync Products (Cascading Update)
      setProducts(prevProducts => {
          let hasUpdates = false;
          const updatedProducts = prevProducts.map(p => {
            if (p.channel === channel && p.subCategory === trimmedOld) {
                console.log(`[Sync] Updating product "${p.name}": ${trimmedOld} -> ${trimmedNew}`);
                hasUpdates = true;
                return { ...p, subCategory: trimmedNew };
            }
            return p;
          });
          return hasUpdates ? updatedProducts : prevProducts;
      });

      // Explicit Feedback for user
      setTimeout(() => alert(`✅ Đã đổi tên thành: "${trimmedNew}"`), 100);
  };

  const handleCopyProductToSchedule = (product: Product) => {
    checkPermissions('write');
    const today = getVietnamDateString();
    const fullDescription = `${product.description || ''}\n---\n[Thông tin sản phẩm]\n- Danh mục: ${product.subCategory || 'Chung'}\n- Tags: ${product.tags.join(', ')}`;
    const draftTask: Task = {
        id: '', 
        productId: product.id, 
        title: `Lên bài: ${product.name}`, 
        channel: product.channel, 
        date: today, 
        startTime: '09:00', 
        duration: 90, 
        isCompleted: false,
        priority: 'Medium',
        notes: fullDescription.trim(), 
        notionSynced: false
    };
    setEditingTask(draftTask);
    setIsModalOpen(true);
  };

  // --- AI Logic ---
  const handleOpenAIModal = (dateStr?: string) => {
    const targetDate = dateStr || getVietnamDateString();
    setAiTargetDate(targetDate);
    setIsAIModalOpen(true);
  };

  const handleGenerateSchedule = async (focus: string, shift: string, selectedDate: string) => {
    if (products.length === 0) {
        alert("Kho sản phẩm đang trống! Vui lòng thêm sản phẩm vào kho.");
        setCurrentView('inventory');
        setIsAIModalOpen(false);
        return;
    }
    setIsGenerating(true);
    const newTasks = await generateScheduleSuggestions(selectedDate, tasks, products, focus, shift);
    if (newTasks.length > 0) {
      checkPermissions('write');
      setTasks(prev => [...prev, ...newTasks]);
      const now = new Date().toISOString();
      const productIdsScheduled = new Set(newTasks.map(t => t.productId).filter(Boolean));
      setProducts(prevProducts => prevProducts.map(p => {
          if (productIdsScheduled.has(p.id)) return { ...p, lastScheduledAt: now };
          return p;
      }));
      setCurrentDate(new Date(selectedDate));
      if (currentView !== 'calendar') setCurrentView('calendar');
      setIsAIModalOpen(false);
      alert(`Đã thêm ${newTasks.length} công việc!`);
    } else {
      alert("Không thể tạo lịch. Có thể kho chưa đủ dữ liệu hoặc ngày đã đầy.");
    }
    setIsGenerating(false);
  };

  return (
    <div className="flex h-screen bg-gray-50 dark:bg-gray-900 font-sans transition-colors duration-200">
      <Sidebar 
        currentView={currentView} 
        setView={setCurrentView} 
        toggleTheme={toggleTheme} 
        isDark={isDark}
        onQuickAdd={handleQuickAdd}
      />
      <main className="flex-1 overflow-hidden p-2 lg:p-6">
        {currentView === 'dashboard' && <Dashboard tasks={tasks} onAutoAllocate={() => handleOpenAIModal()} />}
        {currentView === 'calendar' && <CalendarView tasks={tasks} onTaskClick={handleTaskClick} onSlotClick={handleSlotClick} onToggleComplete={toggleTaskComplete} onAutoAllocate={handleOpenAIModal} currentDate={currentDate} setCurrentDate={setCurrentDate} isGenerating={isGenerating} />}
        {currentView === 'inventory' && <InventoryView products={products} categories={categories} onAddProduct={handleAddProduct} onUpdateProduct={handleUpdateProduct} onDeleteProduct={handleDeleteProduct} onCopyToSchedule={handleCopyProductToSchedule} onAddSubCategory={handleAddSubCategory} onRenameSubCategory={handleRenameSubCategory} />}
        {currentView === 'notes' && <NotesView tasks={tasks} onToggleComplete={toggleTaskComplete} onTaskClick={handleTaskClick} />}
        {currentView === 'reports' && <Dashboard tasks={tasks} onAutoAllocate={() => handleOpenAIModal()} />}
        {currentView === 'settings' && <NotionSettings />}
      </main>
      <TaskModal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} onSave={handleTaskSave} onDelete={handleTaskDelete} initialDate={selectedDate} initialTime={selectedTime} taskToEdit={editingTask} />
      <AIPlannerModal isOpen={isAIModalOpen} onClose={() => setIsAIModalOpen(false)} onGenerate={handleGenerateSchedule} targetDate={aiTargetDate} isGenerating={isGenerating} />
    </div>
  );
};
export default App;
