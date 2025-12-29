
import React, { useState, useEffect } from 'react';
import { X, Clock, Calendar as CalendarIcon, Tag, AlertCircle, Trash2 } from 'lucide-react';
import { Task, ChannelType, CHANNELS } from '../types';

interface TaskModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (task: Task) => void;
  onDelete: (taskId: string) => void;
  initialDate?: string;
  initialTime?: string;
  taskToEdit?: Task | null;
}

const TaskModal: React.FC<TaskModalProps> = ({ isOpen, onClose, onSave, onDelete, initialDate, initialTime, taskToEdit }) => {
  const [title, setTitle] = useState('');
  const [channel, setChannel] = useState<ChannelType>('Gia dụng');
  const [date, setDate] = useState('');
  const [startTime, setStartTime] = useState('09:00');
  const [duration, setDuration] = useState(60);
  const [priority, setPriority] = useState<'High' | 'Medium' | 'Low'>('Medium');
  const [notes, setNotes] = useState('');

  // Function to generate ID safely
  const generateId = () => {
    return Date.now().toString(36) + Math.random().toString(36).substr(2);
  };

  useEffect(() => {
    if (isOpen) {
      if (taskToEdit) {
        setTitle(taskToEdit.title);
        setChannel(taskToEdit.channel);
        setDate(taskToEdit.date);
        setStartTime(taskToEdit.startTime);
        setDuration(taskToEdit.duration);
        setPriority(taskToEdit.priority);
        setNotes(taskToEdit.notes || '');
      } else {
        setTitle('');
        setChannel('Gia dụng');
        setDate(initialDate || new Date().toISOString().split('T')[0]);
        setStartTime(initialTime || '09:00');
        setDuration(60);
        setPriority('Medium');
        setNotes('');
      }
    }
  }, [isOpen, initialDate, initialTime, taskToEdit]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const newTask: Task = {
      // Logic ID: Nếu có ID sẵn (taskToEdit có ID thực) -> dùng ID đó. 
      // Nếu taskToEdit là null hoặc ID rỗng (task nháp từ sản phẩm) -> tạo ID mới
      id: (taskToEdit && taskToEdit.id) ? taskToEdit.id : generateId(),
      title,
      channel,
      date,
      startTime,
      duration,
      isCompleted: taskToEdit ? taskToEdit.isCompleted : false,
      priority,
      notes,
      notionSynced: taskToEdit ? taskToEdit.notionSynced : false,
      productId: taskToEdit ? taskToEdit.productId : undefined // Preserve link
    };
    onSave(newTask);
    onClose();
  };

  const handleDeleteClick = (e: React.MouseEvent) => {
    // FORCE STOP: Ngăn chặn mọi sự kiện khác
    e.preventDefault();
    e.stopPropagation();
    
    // Kiểm tra ID và thực thi xóa ngay lập tức
    if (taskToEdit && taskToEdit.id) {
        onDelete(taskToEdit.id);
    } else {
        // Fallback: Nếu không tìm thấy ID (hiếm gặp), log lỗi hoặc thử xử lý
        console.warn("Không tìm thấy ID công việc để xóa");
        // Vẫn gọi onDelete với chuỗi rỗng để App xử lý logic fallback nếu cần
        onDelete("");
    }
  };
  
  // Xác định tiêu đề modal: Chỉ hiện 'Chỉnh sửa' nếu thực sự đang sửa (có ID)
  const isEditingExisting = taskToEdit && taskToEdit.id !== '';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
      {/* Reduced width to max-w-sm and adjusted padding */}
      <div className="bg-white dark:bg-gray-800 rounded-xl w-full max-w-sm shadow-2xl transform transition-all">
        {/* Compact Header */}
        <div className="flex items-center justify-between px-4 py-3 border-b border-gray-100 dark:border-gray-700">
          <h2 className="text-base font-bold text-gray-800 dark:text-white">
            {isEditingExisting ? 'Chỉnh sửa công việc' : 'Thêm công việc mới'}
          </h2>
          <button onClick={onClose} className="text-gray-500 hover:text-gray-700 dark:hover:text-gray-300">
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-4 space-y-2.5">
          {/* Title - Compact */}
          <div>
            <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-0.5">Tiêu đề</label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Ví dụ: Quay video..."
              className="w-full px-2.5 py-1.5 text-sm rounded-lg border border-gray-200 dark:border-gray-600 bg-gray-50 dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 outline-none"
            />
          </div>

          {/* Channel Selection - Compact */}
          <div>
            <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">Kênh mục tiêu</label>
            <div className="grid grid-cols-3 gap-1.5">
              {(Object.keys(CHANNELS) as ChannelType[]).map((c) => (
                <button
                  type="button"
                  key={c}
                  onClick={() => setChannel(c)}
                  className={`py-1 px-1 rounded-lg text-xs font-medium transition-all border ${
                    channel === c
                      ? `border-blue-500 bg-blue-50 dark:bg-blue-900/50 text-blue-700 dark:text-blue-300`
                      : 'border-transparent bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-400 hover:bg-gray-200 dark:hover:bg-gray-600'
                  }`}
                >
                  {c}
                </button>
              ))}
            </div>
          </div>

          {/* Date & Time - Compact Grid */}
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-0.5">Ngày</label>
              <div className="relative">
                <CalendarIcon className="absolute left-2.5 top-2 text-gray-400" size={14} />
                <input
                  type="date"
                  required
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="w-full pl-8 pr-2 py-1.5 text-sm rounded-lg border border-gray-200 dark:border-gray-600 bg-gray-50 dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 outline-none"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-0.5">Giờ bắt đầu</label>
              <div className="relative">
                <Clock className="absolute left-2.5 top-2 text-gray-400" size={14} />
                <input
                  type="time"
                  required
                  value={startTime}
                  onChange={(e) => setStartTime(e.target.value)}
                  className="w-full pl-8 pr-2 py-1.5 text-sm rounded-lg border border-gray-200 dark:border-gray-600 bg-gray-50 dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 outline-none"
                />
              </div>
            </div>
          </div>

          {/* Duration & Priority - Compact Grid */}
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-0.5">Thời lượng</label>
              <select
                value={duration}
                onChange={(e) => setDuration(Number(e.target.value))}
                className="w-full px-2 py-1.5 text-sm rounded-lg border border-gray-200 dark:border-gray-600 bg-gray-50 dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 outline-none"
              >
                <option value={30}>30 phút</option>
                <option value={45}>45 phút</option>
                <option value={60}>1 giờ</option>
                <option value={90}>1.5 giờ</option>
                <option value={120}>2 giờ</option>
                <option value={180}>3 giờ</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-0.5">Ưu tiên</label>
              <div className="relative">
                <AlertCircle className="absolute left-2.5 top-2 text-gray-400" size={14} />
                <select
                  value={priority}
                  onChange={(e) => setPriority(e.target.value as any)}
                  className="w-full pl-8 pr-2 py-1.5 text-sm rounded-lg border border-gray-200 dark:border-gray-600 bg-gray-50 dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 outline-none"
                >
                  <option value="High">Cao 🔴</option>
                  <option value="Medium">Vừa 🟡</option>
                  <option value="Low">Thấp 🟢</option>
                </select>
              </div>
            </div>
          </div>

          {/* Notes - Compact */}
          <div>
            <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-0.5">Ghi chú</label>
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Ghi chú..."
              rows={2}
              className="w-full px-3 py-1.5 text-sm rounded-lg border border-gray-200 dark:border-gray-600 bg-gray-50 dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 outline-none resize-none"
            ></textarea>
          </div>

          <div className="pt-2 flex items-center gap-2">
            {isEditingExisting && (
                <button
                    type="button"
                    onClick={handleDeleteClick}
                    className="mr-auto px-2 py-1.5 text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg transition-colors font-medium flex items-center gap-1 text-xs"
                >
                    <Trash2 size={14} />
                    <span>Xóa</span>
                </button>
            )}
            
            <div className={`flex gap-2 ${!isEditingExisting ? 'w-full justify-end' : ''}`}>
                <button
                type="button"
                onClick={onClose}
                className="px-3 py-1.5 text-xs text-gray-700 dark:text-gray-300 font-medium hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors"
                >
                Hủy
                </button>
                <button
                type="submit"
                className="px-3 py-1.5 text-xs bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-lg shadow-md shadow-blue-200 dark:shadow-none transition-all"
                >
                {isEditingExisting ? 'Lưu' : 'Tạo lịch'}
                </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};

export default TaskModal;
