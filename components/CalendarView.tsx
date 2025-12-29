import React, { useState } from 'react';
import { ChevronLeft, ChevronRight, Wand2, Check, ExternalLink } from 'lucide-react';
import { Task, CHANNELS, ChannelType } from '../types';

interface CalendarViewProps {
  tasks: Task[];
  onTaskClick: (task: Task) => void;
  onSlotClick: (date: string, time: string) => void;
  onToggleComplete: (task: Task) => void;
  onAutoAllocate: (date: string) => void;
  currentDate: Date;
  setCurrentDate: (date: Date) => void;
  isGenerating?: boolean;
}

const CalendarView: React.FC<CalendarViewProps> = ({
  tasks,
  onTaskClick,
  onSlotClick,
  onToggleComplete,
  onAutoAllocate,
  currentDate,
  setCurrentDate,
  isGenerating
}) => {
  const getDaysOfWeek = (date: Date) => {
    const start = new Date(date);
    const day = start.getDay();
    const diff = start.getDate() - day + (day === 0 ? -6 : 1); // Adjust when day is Sunday
    start.setDate(diff);
    
    const days = [];
    for (let i = 0; i < 7; i++) {
      const d = new Date(start);
      d.setDate(start.getDate() + i);
      days.push(d);
    }
    return days;
  };

  const weekDays = getDaysOfWeek(currentDate);
  const hours = Array.from({ length: 17 }, (_, i) => i + 7); // 7:00 to 23:00

  const getTasksForCell = (day: Date, hour: number) => {
    const dateStr = day.toISOString().split('T')[0];
    return tasks.filter((t) => {
      if (t.date !== dateStr) return false;
      const [h] = t.startTime.split(':').map(Number);
      return h === hour;
    });
  };

  const calculateTopOffset = (startTime: string) => {
    const [_, m] = startTime.split(':').map(Number);
    return (m / 60) * 100;
  };

  const calculateHeight = (duration: number) => {
    // 64px is approximate height of one hour cell
    // This is relative to the cell height
    return (duration / 60) * 100;
  };

  const nextWeek = () => {
    const d = new Date(currentDate);
    d.setDate(d.getDate() + 7);
    setCurrentDate(d);
  };

  const prevWeek = () => {
    const d = new Date(currentDate);
    d.setDate(d.getDate() - 7);
    setCurrentDate(d);
  };

  return (
    <div className="flex flex-col h-full bg-white dark:bg-gray-800 rounded-2xl shadow-sm overflow-hidden border border-gray-200 dark:border-gray-700">
      {/* Header Controls */}
      <div className="p-4 flex items-center justify-between border-b border-gray-200 dark:border-gray-700">
        <div className="flex items-center gap-4">
          <h2 className="text-xl font-bold text-gray-800 dark:text-white">
            Tháng {currentDate.getMonth() + 1}, {currentDate.getFullYear()}
          </h2>
          <div className="flex items-center bg-gray-100 dark:bg-gray-700 rounded-lg p-1">
            <button onClick={prevWeek} className="p-1 hover:bg-white dark:hover:bg-gray-600 rounded-md shadow-sm transition-all">
              <ChevronLeft size={20} className="text-gray-600 dark:text-gray-300" />
            </button>
            <button onClick={nextWeek} className="p-1 hover:bg-white dark:hover:bg-gray-600 rounded-md shadow-sm transition-all">
              <ChevronRight size={20} className="text-gray-600 dark:text-gray-300" />
            </button>
          </div>
        </div>
        
        <div className="flex gap-2">
            <button
                onClick={() => onAutoAllocate(weekDays[0].toISOString().split('T')[0])} // Just triggers for current visible day/week context in real app
                disabled={isGenerating}
                className="flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-indigo-500 to-purple-600 text-white rounded-xl font-medium shadow-md hover:opacity-90 transition-all disabled:opacity-50"
            >
                <Wand2 size={18} className={isGenerating ? "animate-spin" : ""} />
                {isGenerating ? "AI sắp xếp (9h-20h)" : "AI Sắp xếp (Thử nghiệm)"}
            </button>
        </div>
      </div>

      {/* Calendar Grid */}
      <div className="flex-1 overflow-auto relative">
        <div className="min-w-[800px]">
            {/* Header Row: Days */}
            <div className="grid grid-cols-8 sticky top-0 z-20 bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 shadow-sm">
                <div className="p-3 text-center text-xs font-semibold text-gray-400 border-r border-gray-100 dark:border-gray-700">
                    GMT+7
                </div>
                {weekDays.map((day, idx) => {
                    const isToday = new Date().toDateString() === day.toDateString();
                    return (
                        <div key={idx} className={`p-3 text-center border-r border-gray-100 dark:border-gray-700 ${isToday ? 'bg-blue-50 dark:bg-blue-900/20' : ''}`}>
                            <div className="text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">
                                {['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'][day.getDay()]}
                            </div>
                            <div className={`text-lg font-bold mt-1 w-8 h-8 flex items-center justify-center mx-auto rounded-full ${isToday ? 'bg-blue-600 text-white' : 'text-gray-800 dark:text-gray-200'}`}>
                                {day.getDate()}
                            </div>
                        </div>
                    );
                })}
            </div>

            {/* Time Grid */}
            <div className="relative">
                {hours.map((hour) => (
                    <div key={hour} className="grid grid-cols-8 h-16 group">
                        {/* Time Label */}
                        <div className="text-xs font-medium text-gray-500 dark:text-gray-400 text-right pr-3 pt-2 border-r border-gray-100 dark:border-gray-700 bg-white dark:bg-gray-800 sticky left-0 z-10">
                            {hour}:00
                        </div>

                        {/* Day Cells */}
                        {weekDays.map((day, dayIdx) => {
                             const dayTasks = getTasksForCell(day, hour);
                             const dateStr = day.toISOString().split('T')[0];
                             const timeStr = `${hour.toString().padStart(2, '0')}:00`;
                             
                             // Working hours logic: Mon(1) - Sat(6), 09:00 - 20:00 (end at 20:00)
                             const isWorkDay = day.getDay() !== 0;
                             const isWorkHour = hour >= 9 && hour < 20;
                             const isWorkBlock = isWorkDay && isWorkHour;

                             return (
                                <div 
                                    key={dayIdx} 
                                    className={`border-r border-b border-gray-100 dark:border-gray-700/50 relative transition-colors cursor-pointer
                                        ${isWorkBlock 
                                            ? 'bg-amber-50/60 dark:bg-amber-900/10' // Active work zone - Warm/Productive feel
                                            : 'bg-slate-50/50 dark:bg-slate-800/30' // Off hours - slightly grayed
                                        }
                                        hover:bg-white dark:hover:bg-gray-700/50
                                    `}
                                    onClick={() => onSlotClick(dateStr, timeStr)}
                                >
                                    {/* Render Tasks Absolute Positioned */}
                                    {dayTasks.map(task => {
                                        const channelStyle = CHANNELS[task.channel];
                                        return (
                                            <div
                                                key={task.id}
                                                onClick={(e) => { e.stopPropagation(); onTaskClick(task); }}
                                                className={`absolute left-0.5 right-0.5 rounded-lg p-2 text-xs border-l-[3px] shadow-sm cursor-pointer hover:brightness-95 transition-all z-10 overflow-hidden ${
                                                    task.isCompleted ? 'opacity-60 grayscale' : ''
                                                } ${channelStyle.bg} ${channelStyle.darkBg} ${channelStyle.color}`}
                                                style={{
                                                    top: `${calculateTopOffset(task.startTime)}%`,
                                                    height: `calc(${calculateHeight(task.duration)}% - 2px)`,
                                                    zIndex: 10
                                                }}
                                            >
                                                <div className="flex items-start justify-between">
                                                    <span className="font-bold truncate">{task.title}</span>
                                                    {task.notionSynced && <ExternalLink size={10} className="opacity-70 flex-shrink-0" />}
                                                </div>
                                                <div className="flex items-center gap-1 mt-0.5 opacity-90 text-[10px]">
                                                    <span className="font-semibold">{task.startTime}</span>
                                                    <span>•</span>
                                                    <span>{task.duration}p</span>
                                                </div>
                                                
                                                <button 
                                                    onClick={(e) => { e.stopPropagation(); onToggleComplete(task); }}
                                                    className={`absolute bottom-1 right-1 p-0.5 rounded-full transition-colors ${task.isCompleted ? 'bg-green-500 text-white' : 'bg-black/5 hover:bg-black/10 text-gray-600 dark:text-gray-400'}`}
                                                >
                                                    <Check size={12} />
                                                </button>
                                            </div>
                                        );
                                    })}
                                </div>
                            );
                        })}
                    </div>
                ))}
            </div>
        </div>
      </div>
    </div>
  );
};

export default CalendarView;