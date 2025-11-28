
import { GoogleGenAI, Type, Schema } from "@google/genai";
import { AuditResult } from "../types";

// Helper to convert File to Base64
const fileToGenerativePart = async (file: File): Promise<string> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const base64String = reader.result as string;
      // Remove data url prefix (e.g. "data:image/jpeg;base64,")
      const base64Data = base64String.split(',')[1];
      resolve(base64Data);
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
};

const responseSchema: Schema = {
  type: Type.OBJECT,
  properties: {
    overallScore: {
      type: Type.NUMBER,
      description: "0到100的评分，100分表示完全合规且质量极高。",
    },
    riskLevel: {
      type: Type.STRING,
      enum: ["LOW", "MEDIUM", "HIGH"],
      description: "内容的整体风险等级。",
    },
    summary: {
      type: Type.STRING,
      description: "审核结果的简要总结（中文）。",
    },
    issues: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          category: {
            type: Type.STRING,
            description: "违规类别（例如：服装、面部、敏感信息、价值观、文字内容）。",
          },
          description: {
            type: Type.STRING,
            description: "具体违规内容的详细说明（中文）。",
          },
          severity: {
            type: Type.STRING,
            enum: ["INFO", "WARNING", "CRITICAL"],
            description: "违规的严重程度。",
          },
          probability: {
            type: Type.NUMBER,
            description: "问题存在的置信度百分比 (0-100)。",
          },
          ruleReference: {
            type: Type.STRING,
            description: "违反的具体规则引用（例如：'安全规则 - 尖锐物品'）。",
          },
        },
        required: ["category", "description", "severity", "probability"],
      },
    },
    textAnalysis: {
      type: Type.OBJECT,
      description: "仅针对文本内容的深度分析，如果是图片且不含文字可为空。",
      properties: {
        typos: {
          type: Type.ARRAY,
          items: { type: Type.STRING },
          description: "发现的错别字列表，格式为'错误->正确'。",
        },
        punctuation: {
          type: Type.ARRAY,
          items: { type: Type.STRING },
          description: "发现的标点符号使用错误。",
        },
        betterPhrasing: {
          type: Type.ARRAY,
          items: { type: Type.STRING },
          description: "句式优化建议。",
        },
      }
    },
    optimizationSuggestions: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description: "针对图片的美术优化建议（构图、色彩、光影），或针对文本的整体润色建议。",
    }
  },
  required: ["overallScore", "riskLevel", "summary", "issues"],
};

const getApiKey = (userProvidedKey?: string): string => {
  if (userProvidedKey && userProvidedKey.trim() !== "") {
    return userProvidedKey;
  }
  
  // Fallback to environment variables
  const envKey = process.env.API_KEY || 
                 (import.meta as any).env?.VITE_API_KEY || 
                 process.env.REACT_APP_API_KEY;
                 
  if (!envKey) {
    throw new Error("API Key missing. Please provide a key in settings or configure environment variables.");
  }
  
  return envKey;
};

export const analyzeImageWithGemini = async (file: File, customRules: string, userApiKey?: string): Promise<AuditResult> => {
  try {
    const apiKey = getApiKey(userApiKey);
    const ai = new GoogleGenAI({ apiKey });
    
    // Using gemini-2.5-flash for efficient multimodal analysis
    const modelId = "gemini-2.5-flash"; 

    const base64Data = await fileToGenerativePart(file);

    const response = await ai.models.generateContent({
      model: modelId,
      contents: {
        parts: [
          {
            inlineData: {
              mimeType: file.type,
              data: base64Data
            }
          },
          {
            text: "请根据提供的系统指令（审核标准）分析这张在线教育插图。如果是图片，请重点提供【图片优化建议】。请务必用中文（简体）返回结果。"
          }
        ]
      },
      config: {
        systemInstruction: customRules,
        responseMimeType: "application/json",
        responseSchema: responseSchema,
        temperature: 0.2,
      }
    });

    const textResponse = response.text;
    if (!textResponse) {
      throw new Error("No response from AI");
    }

    const result = JSON.parse(textResponse) as AuditResult;
    return result;

  } catch (error) {
    console.error("Gemini Image Analysis Failed:", error);
    throw error;
  }
};

export const analyzeTextWithGemini = async (text: string, customRules: string, userApiKey?: string): Promise<AuditResult> => {
  try {
    const apiKey = getApiKey(userApiKey);
    const ai = new GoogleGenAI({ apiKey });
    const modelId = "gemini-2.5-flash";

    const response = await ai.models.generateContent({
      model: modelId,
      contents: {
        parts: [
          {
            text: `请根据提供的系统指令（审核标准）分析以下在线教育文本内容。请重点关注第12点【文本审校与优化】，提供错别字、标点和句式建议。请务必用中文（简体）返回结果。\n\n待审核文本内容：\n"${text}"`
          }
        ]
      },
      config: {
        systemInstruction: customRules,
        responseMimeType: "application/json",
        responseSchema: responseSchema,
        temperature: 0.2,
      }
    });

    const textResponse = response.text;
    if (!textResponse) {
      throw new Error("No response from AI");
    }

    const result = JSON.parse(textResponse) as AuditResult;
    return result;

  } catch (error) {
    console.error("Gemini Text Analysis Failed:", error);
    throw error;
  }
};
