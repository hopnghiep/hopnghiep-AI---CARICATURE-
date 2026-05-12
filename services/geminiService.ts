
import { GoogleGenAI, Type } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

export class RateLimitError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'RateLimitError';
  }
}

const parseGeminiError = (error: unknown): [boolean, string] => {
  if (error instanceof Error) {
    let message = error.message;
    if (message.includes('429') || message.includes('RESOURCE_EXHAUSTED')) {
      return [true, "Hệ thống đang bận. Vui lòng thử lại sau giây lát."];
    }
    return [false, message || "Đã xảy ra lỗi từ hệ thống AI."];
  }
  return [false, "Đã xảy ra lỗi không xác định."];
};

const stylePrompts: { [key: string]: string } = {
  'Detailed Ink & Wash': "a highly detailed, artistic caricature using fine ink lines and watercolor washes.",
  'Krüger\'s Painterly': "a hyper-realistic, grotesque, and painterly caricature in the style of Sebastian Krüger, focusing on extreme skin textures and bold anatomical distortion.",
  'Mort Drucker': "a masterful pen-and-ink caricature in the style of Mort Drucker from MAD Magazine, with expressive lines, complex hatching, and dynamic body language.",
  'Al Hirschfeld': "an elegant, minimalist caricature in the iconic style of Al Hirschfeld, using fluid, continuous flowing black lines on a clean background, capturing the essence with zero shading.",
  'Jan Op De Beeck': "a classic Flemish caricature style by Jan Op De Beeck, featuring a significantly enlarged head on a tiny body, soft painterly transitions, and clean outlines.",
  'Jason Seiler': "a high-end digital oil painting caricature in the style of Jason Seiler, highly detailed with sophisticated lighting, realistic textures, and soulful, exaggerated expressions.",
  'Hermann Mejia': "a modern, textured caricature in the style of Hermann Mejia, mixing traditional watercolor feel with bold, sharp character design and rich color depth.",
  'Tom Richmond': "a classic MAD Magazine comic style by Tom Richmond, featuring strong caricature construction, humorous proportions, and detailed line work.",
  'Street Fair Color': "a bright, colorful, and fun street fair caricature with a large head on a small body, typical of live festival drawings.",
  'Simple Cartoon': "a clean, modern cartoon style with bold outlines and flat colors.",
  'Line Art': "minimalist black and white line art focusing on clean, fluid strokes."
};

/**
 * Phân tích khuôn mặt để tự động gợi ý các mức độ biến đổi.
 */
export async function detectFacialFeatures(base64ImageData: string, mimeType: string, parts: string[]): Promise<Record<string, number>> {
  const prompt = `
    Analyze the person's face in this image. 
    Calculate the natural proportions of their features relative to an AVERAGE HUMAN face.
    For each of the following parts, provide a "natural weight" from 0 to 100.
    - 50 means the feature is perfectly AVERAGE.
    - 0 means the feature is extremely SMALL or non-existent compared to average.
    - 100 means the feature is extremely LARGE or prominent compared to average.

    This is NOT for caricature exaggeration yet; it is to establish their natural baseline.
    
    CRITICAL - Facial Hair Classification:
    - 'moustache': Upper lip hair.
    - 'sideburns': Cheek and jawline hair.
    - 'goatee': Chin hair.
    
    Parts to analyze: ${parts.join(', ')}.
    
    Return the result ONLY as a JSON object where keys are the part names and values are integers.
  `;

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: {
        parts: [
          { inlineData: { data: base64ImageData, mimeType: mimeType } },
          { text: prompt }
        ]
      },
      config: {
        responseMimeType: "application/json",
      }
    });

    const text = response.text;
    if (text) {
      try {
        return JSON.parse(text);
      } catch (e) {
        throw new Error("Dữ liệu phân tích khuôn mặt không hợp lệ.");
      }
    }
    throw new Error("Không thể phân tích khuôn mặt.");
  } catch (error) {
    const [isRate, msg] = parseGeminiError(error);
    throw isRate ? new RateLimitError(msg) : new Error(msg);
  }
}

/**
 * Tạo ảnh nền chân thực từ prompt văn bản.
 */
export async function generateRealisticImage(prompt: string): Promise<string> {
  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash-image',
      contents: { parts: [{ text: `Generate a high-quality realistic background image based on this description: ${prompt}. The image should be a background landscape or setting, 1:1 aspect ratio, high definition.` }] },
    });
    const part = response.candidates?.[0]?.content?.parts?.find(p => p.inlineData);
    if (part?.inlineData) return part.inlineData.data;
    throw new Error("AI không trả về hình ảnh nền.");
  } catch (error) {
    const [isRate, msg] = parseGeminiError(error);
    throw isRate ? new RateLimitError(msg) : new Error(msg);
  }
}

/**
 * Tạo biếm họa với cường độ biến đổi kiểm soát.
 */
export async function generateCaricature(
    base64ImageData: string, 
    mimeType: string, 
    style: string, 
    influence: number,
    features: string[] = [],
    colorMode: 'color' | 'bw' = 'color',
    previousResultBase64?: string,
    backgroundImageData?: string,
    featureIllustrations?: Record<string, string>,
    userRequest?: string
): Promise<string> {
  const styleInstruction = stylePrompts[style] || stylePrompts['Detailed Ink & Wash'];
  const featureList = features.length > 0 
    ? `### FEATURE-SPECIFIC EXAGGERATION (HIGHEST PRIORITY):\n- ${features.join('\n- ')}` 
    : '';
  const colorInstruction = colorMode === 'bw' ? 'Render strictly in black and white.' : 'Render in full vibrant color.';

  const parts: any[] = [
    { inlineData: { data: base64ImageData, mimeType: mimeType } } // Index 0
  ];

  let prompt = `**OBJECTIVE:** Professional caricature transformation.\n`;
  prompt += `**STYLE:** ${styleInstruction}\n`;
  prompt += `**GLOBAL EXAGGERATION INTENSITY:** ${influence}%\n`;
  if (userRequest) {
    prompt += `**USER SPECIAL REQUESTS:** ${userRequest}\n`;
  }
  prompt += `\n**MANDATORY INSTRUCTIONS:**\n`;
  prompt += `1. **USER PRIORITY:** The listed specific part intensities below are manual overrides. You MUST apply these distortions precisely as requested, even if they seem extreme or diverge from the photo.\n`;
  prompt += `2. **STRICT 0% RULE:** If GLOBAL EXAGGERATION is 0%, do not stylize the *overall* face, BUT you MUST still apply any specific features listed below that have > 0% intensity.\n`;
  prompt += `3. **FEATURE SPECIFICITY:**\n`;
  prompt += `   - 0%: No change to this part.\n`;
  prompt += `   - 50%: Bold exaggeration.\n`;
  prompt += `   - 100%: Extreme, structural, and comic-style exaggeration.\n`;
  prompt += `\n${featureList}\n`;
  prompt += `\n**FACIAL HAIR HANDLING:** Render moustache, sideburns, and goatee distinctly as per the instructions.\n`;
  prompt += `**COLOR:** ${colorInstruction}\n`;

  if (featureIllustrations && typeof featureIllustrations === 'object') {
    const validIllustrations = Object.entries(featureIllustrations).filter(([_, data]) => data && typeof data === 'string');
    if (validIllustrations.length > 0) {
      prompt += `\n**REF ILLUSTRATIONS:** Follow visual style/shape from these parts:\n`;
      validIllustrations.forEach(([id, base64]) => {
        if (base64 && base64.includes(',')) {
          const raw = base64.split(',')[1];
          if (raw) {
            parts.push({ inlineData: { data: raw, mimeType: 'image/png' } });
            prompt += `- Use image index ${parts.length - 1} as reference for the "${id}".\n`;
          }
        }
      });
    }
  }

  if (backgroundImageData && backgroundImageData.includes(',')) {
    const bgBase64 = backgroundImageData.split(',')[1];
    if (bgBase64) {
      parts.push({ inlineData: { data: bgBase64, mimeType: 'image/png' } });
      prompt += `\n**BACKGROUND:** Place subject in the environment of image index ${parts.length - 1}.`;
    }
  }

  prompt += `\n**OUTPUT:** Only the generated image. No text explanation. Respect the 0% intensity rule as "no anatomical change".`;
  parts.push({ text: prompt });

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash-image',
      contents: { parts },
      config: { imageConfig: { aspectRatio: '1:1' } },
    });

    const part = response.candidates?.[0]?.content?.parts?.find(p => p.inlineData);
    if (part?.inlineData) return part.inlineData.data;
    throw new Error("AI không trả về hình ảnh.");
  } catch (error) {
    const [isRate, msg] = parseGeminiError(error);
    throw isRate ? new RateLimitError(msg) : new Error(msg);
  }
}

export async function removeBackground(base64ImageData: string, mimeType: string): Promise<string> {
  const prompt = `Isolate subject. Return PNG with transparency. No background.`;
  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash-image',
      contents: {
        parts: [
          { inlineData: { data: base64ImageData, mimeType: mimeType } },
          { text: prompt },
        ],
      },
      config: { imageConfig: { aspectRatio: '1:1' } },
    });
    const part = response.candidates?.[0]?.content?.parts?.find(p => p.inlineData);
    if (part?.inlineData) return part.inlineData.data;
    throw new Error("Lỗi xóa nền.");
  } catch (error) {
    const [isRate, msg] = parseGeminiError(error);
    throw isRate ? new RateLimitError(msg) : new Error(msg);
  }
}
