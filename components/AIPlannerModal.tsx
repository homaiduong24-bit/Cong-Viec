
import React, { useState, useEffect } from 'react';
import { X, Sparkles, Briefcase, Coffee, Sun, Moon, Calendar } from 'lucide-react';

interface AIPlannerModalProps {
  isOpen: boolean;
  onClose: () => void;
  onGenerate: (focus: string, shift: string, selectedDate: string) => void;
  targetDate: string;
  isGenerating: boolean;
}

const AIPlannerModal: React.FC<AIPlannerModalProps> = ({ 
  isOpen, 
  onClose, 
  onGenerate, 
  targetDate,
  isGenerating 
}) => {
  const [focus, setFocus] = useState('');
  const [shift, setShift] = useState('full'); // full, morning, afternoon, evening
  const [dateInput, setDateInput] = useState(targetDate);

  useEffect(() => {
    if (isOpen) {
      setDateInput(targetDate);
    }
  }, [isOpen, targetDate]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onGenerate(focus, shift, dateInput);
  };

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
      <div className="bg-white dark:bg-gray-800 rounded-2xl w-full max-w-md shadow-2xl overflow-hidden animate-in fade-in zoom-in duration-200">
        
        {/* Header with Gradient */}
        <div className="bg-gradient-to-r from-indigo-600 to-purple-600 p-6 text-white relative">
          <button 
            onClick={onClose}
            className="absolute top-4 right-4 text-white/80 hover:text-white transition-colors"
            disabled={isGenerating}
          >
            <X size={20} />
          </button>
          <div className="flex items-center gap-3 mb-2">
            <div className="p-2 bg-white/20 rounded-lg backdrop-blur-md">
              <Sparkles size={24} className="text-yellow-300" />
            </div>
            <h2 className="text-xl font-bold">AI Trợ lý Lập kế hoạch</h2>
          </div>
          <p className="text-indigo-100 text-sm">
            Tự động sắp xếp công việc tối ưu cho bạn.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          
          {/* Date Selection */}
          <div>
            <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">
              Ngày lập lịch
            </label>
            <div className="relative">
              <Calendar className="absolute left-3 top-2.5 text-gray-400" size={16} />
              <input 
                type="date"
                required
                value={dateInput}
                onChange={(e) => setDateInput(e.target.value)}
                className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-gray-200 dark:border-gray-600 bg-gray-50 dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-purple-500 outline-none font-medium"
              />
            </div>
          </div>

          {/* Focus Input */}
          <div>
            <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">
              Mục tiêu chính hôm nay của bạn là gì?
            </label>
            <textarea
              value={focus}
              onChange={(e) => setFocus(e.target.value)}
              placeholder="Ví dụ: Tập trung quay 3 video review, dành buổi tối nghỉ ngơi..."
              className="w-full px-4 py-3 rounded-xl border border-gray-200 dark:border-gray-600 bg-gray-50 dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-purple-500 outline-none resize-none h-20 text-sm"
              disabled={isGenerating}
            ></textarea>
          </div>

          {/* Shift Selection */}
          <div>
            <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">
              Khung giờ ưu tiên
            </label>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setShift('full')}
                className={`p-3 rounded-xl border text-left transition-all ${
                  shift === 'full' 
                    ? 'border-purple-500 bg-purple-50 dark:bg-purple-900/30 ring-1 ring-purple-500' 
                    : 'border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-700'
                }`}
              >
                <div className="flex items-center gap-2 mb-1">
                  <Briefcase size={16} className={shift === 'full' ? 'text-purple-600' : 'text-gray-500'} />
                  <span className={`text-sm font-bold ${shift === 'full' ? 'text-purple-700 dark:text-purple-300' : 'text-gray-700 dark:text-gray-300'}`}>
                    Cả ngày
                  </span>
                </div>
                <div className="text-xs text-gray-500">09:00 - 20:00</div>
              </button>

              <button
                type="button"
                onClick={() => setShift('morning')}
                className={`p-3 rounded-xl border text-left transition-all ${
                  shift === 'morning' 
                    ? 'border-blue-500 bg-blue-50 dark:bg-blue-900/30 ring-1 ring-blue-500' 
                    : 'border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-700'
                }`}
              >
                <div className="flex items-center gap-2 mb-1">
                  <Coffee size={16} className={shift === 'morning' ? 'text-blue-600' : 'text-gray-500'} />
                  <span className={`text-sm font-bold ${shift === 'morning' ? 'text-blue-700 dark:text-blue-300' : 'text-gray-700 dark:text-gray-300'}`}>
                    Sáng
                  </span>
                </div>
                <div className="text-xs text-gray-500">09:00 - 13:00</div>
              </button>

              <button
                type="button"
                onClick={() => setShift('afternoon')}
                className={`p-3 rounded-xl border text-left transition-all ${
                  shift === 'afternoon' 
                    ? 'border-orange-500 bg-orange-50 dark:bg-orange-900/30 ring-1 ring-orange-500' 
                    : 'border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-700'
                }`}
              >
                <div className="flex items-center gap-2 mb-1">
                  <Sun size={16} className={shift === 'afternoon' ? 'text-orange-600' : 'text-gray-500'} />
                  <span className={`text-sm font-bold ${shift === 'afternoon' ? 'text-orange-700 dark:text-orange-300' : 'text-gray-700 dark:text-gray-300'}`}>
                    Chiều
                  </span>
                </div>
                <div className="text-xs text-gray-500">13:00 - 18:00</div>
              </button>

              <button
                type="button"
                onClick={() => setShift('evening')}
                className={`p-3 rounded-xl border text-left transition-all ${
                  shift === 'evening' 
                    ? 'border-indigo-500 bg-indigo-50 dark:bg-indigo-900/30 ring-1 ring-indigo-500' 
                    : 'border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-700'
                }`}
              >
                <div className="flex items-center gap-2 mb-1">
                  <Moon size={16} className={shift === 'evening' ? 'text-indigo-600' : 'text-gray-500'} />
                  <span className={`text-sm font-bold ${shift === 'evening' ? 'text-indigo-700 dark:text-indigo-300' : 'text-gray-700 dark:text-gray-300'}`}>
                    Tối
                  </span>
                </div>
                <div className="text-xs text-gray-500">18:00 - 22:00</div>
              </button>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="pt-2 flex gap-3">
            <button
              type="button"
              onClick={onClose}
              disabled={isGenerating}
              className="flex-1 py-3 text-sm font-medium text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-xl transition-colors"
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={isGenerating}
              className="flex-1 py-3 bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-700 hover:to-purple-700 text-white font-bold rounded-xl shadow-lg shadow-purple-200 dark:shadow-none transition-all flex items-center justify-center gap-2 disabled:opacity-70"
            >
              {isGenerating ? (
                <>
                  <Sparkles size={18} className="animate-spin" />
                  Đang xử lý...
                </>
              ) : (
                <>
                  <Sparkles size={18} />
                  Tạo lịch ngay
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default AIPlannerModal;
