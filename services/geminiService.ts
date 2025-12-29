
import { GoogleGenAI, Type } from "@google/genai";
import { Task, ChannelType, Product } from "../types";

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY || '' });

// Helper để tính số ngày từ mốc thời gian đến hiện tại
const getDaysDiff = (dateStr?: string): number => {
  if (!dateStr) return 0;
  const past = new Date(dateStr);
  const now = new Date();
  const diffTime = Math.abs(now.getTime() - past.getTime());
  return Math.ceil(diffTime / (1000 * 60 * 60 * 24)); 
};

export const generateScheduleSuggestions = async (
  dateStr: string,
  existingTasks: Task[],
  products: Product[],
  userFocus: string = "",
  shift: string = "full"
): Promise<Task[]> => {
  try {
    const existingSchedule = existingTasks
      .filter(t => t.date === dateStr)
      .map(t => `${t.startTime} - ${t.title} (${t.channel}) [${t.duration} phút]`)
      .join('\n');

    // Chuyển danh sách sản phẩm thành text, cung cấp đầy đủ thông tin để AI đưa vào Notes
    const inventoryList = products.map(p => {
      const refDate = p.lastScheduledAt || p.createdAt;
      const daysPending = getDaysDiff(refDate);
      
      let status = "Mới";
      if (daysPending > 14) status = "CẦN XỬ LÝ GẤP (Tồn > 2 tuần)";
      else if (daysPending > 7) status = "Ưu tiên (Tồn > 1 tuần)";

      return `- ID: ${p.id} 
        | Tên: ${p.name} 
        | Kênh: ${p.channel}${p.subCategory ? ` > ${p.subCategory}` : ''}
        | Mô tả: ${p.description} 
        | Tags: ${p.tags.join(', ')}
        | Trạng thái: ${status} (Chờ ${daysPending} ngày)`;
    }).join('\n');

    let timeWindow = "09:00 đến 20:00 (GMT+7)";
    if (shift === 'morning') timeWindow = "09:00 đến 13:00";
    if (shift === 'afternoon') timeWindow = "13:00 đến 18:00";
    if (shift === 'evening') timeWindow = "18:00 đến 22:00";

    const prompt = `
      Bạn là trợ lý lịch trình thông minh (AI Planner) tại Việt Nam (Múi giờ GMT+7).
      
      NGỮ CẢNH:
      - Ngày lập lịch: ${dateStr}.
      - Khung giờ làm việc: ${timeWindow}.
      - Focus của User: "${userFocus || 'Sắp xếp công việc cân bằng, ƯU TIÊN GIẢI QUYẾT HÀNG TỒN'}"
      
      KHO SẢN PHẨM & TRẠNG THÁI:
      ${inventoryList || "(Kho đang trống)"}

      NHIỆM VỤ CHIẾN LƯỢC:
      1. Chọn sản phẩm phù hợp để lên lịch quay/live.
      2. **LIÊN KẾT DỮ LIỆU**: Trường 'productId' phải chính xác.
      3. **FULL-FILL DATA**: Trường 'notes' KHÔNG ĐƯỢC ĐỂ TRỐNG. Phải tổng hợp chi tiết từ mô tả sản phẩm, danh mục con và tags để người dùng biết phải làm gì.
      4. **TRÁNH TRÙNG**: Lịch cũ đã có: ${existingSchedule || "(Trống)"}
      5. **THỜI GIAN**: Sắp xếp hợp lý theo khung giờ Việt Nam.

      CẤU TRÚC JSON OUTPUT (Mảng các object):
       - productId: (String) ID của sản phẩm.
       - title: (String) Tên công việc (VD: "Quay video: [Tên SP]").
       - channel: (String) Kênh (Gia dụng/Đạo lý/Sức khỏe).
       - startTime: (String) Giờ bắt đầu (HH:mm).
       - duration: (Integer) Thời lượng phút (VD: 60, 90).
       - priority: (String) High/Medium/Low.
       - notes: (String) BẮT BUỘC. Tổng hợp mô tả sản phẩm, sub-category, và hướng dẫn thực hiện.
    `;

    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              productId: { type: Type.STRING },
              title: { type: Type.STRING },
              channel: { type: Type.STRING },
              startTime: { type: Type.STRING },
              duration: { type: Type.INTEGER },
              priority: { type: Type.STRING },
              notes: { type: Type.STRING }
            },
            required: ["productId", "title", "channel", "startTime", "duration", "priority", "notes"]
          }
        }
      }
    });

    const rawTasks = JSON.parse(response.text || "[]");

    // Map response to internal Task structure
    return rawTasks.map((t: any) => ({
      id: crypto.randomUUID(),
      title: t.title,
      channel: t.channel as ChannelType,
      date: dateStr, // Đảm bảo ngày trả về đúng ngày user chọn
      startTime: t.startTime,
      duration: t.duration,
      isCompleted: false,
      priority: t.priority,
      notes: t.notes || `Xử lý sản phẩm ${t.title}`, // Fallback nếu AI quên
      notionSynced: false,
      productId: t.productId
    }));

  } catch (error) {
    console.error("Error generating schedule:", error);
    return [];
  }
};
