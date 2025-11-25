import { GoogleGenAI, Type } from "@google/genai";
import { SkinAnalysisResult } from "../types";

const SYSTEM_INSTRUCTION = `
你是一位《无畏契约》（Valorant）的首席音频设计师和声学研究员。
你的任务是对用户指定的武器皮肤进行“主观音质评测”和“声学拆解”。

分析框架：
1.  **设计背景**：识别皮肤的声效设计灵感（例如：“盖亚”使用了水晶/编钟，“掠夺”使用了暗黑魔法/低频，“电幻普普”使用了赛博朋克合成器）。
2.  **声学拆解 (Acoustic Deconstruction)**：将枪声拆解为具体的层级（如“底鼓层”、“高频碎裂声”、“金属回响”），并估计其主要频段。
3.  **主观听感 (Subjective Evaluation)**：从三个维度评价：
    *   **Attack (起音)**：开火瞬间的冲击力（脆、闷、硬、软？）。
    *   **Sustain/Body (主体)**：声音的质感（金属感、塑料感、有机感、合成感？）。
    *   **Release/Tail (尾音)**：声音的空间衰减（干涩、混响重、回声长？）。

输出要求：
1.  **语言**：必须使用**简体中文**。
2.  **数据源**：根据你的知识库提供相关的维基百科或 Fandom 链接。
`;

export const analyzeSkinSound = async (skinName: string): Promise<SkinAnalysisResult> => {
  // Use process.env.API_KEY as per guidelines
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

  try {
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: `分析皮肤音效：${skinName}`,
      config: {
        systemInstruction: SYSTEM_INSTRUCTION,
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            skinName: { type: Type.STRING },
            elements: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  name: { type: Type.STRING },
                  frequency: { type: Type.STRING },
                  description: { type: Type.STRING },
                },
                required: ["name", "frequency"],
              },
            },
            subjectiveFeel: { type: Type.STRING },
            sources: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  title: { type: Type.STRING },
                  uri: { type: Type.STRING },
                },
                required: ["title", "uri"],
              },
            },
          },
          required: ["skinName", "elements", "subjectiveFeel", "sources"],
        },
      },
    });

    const text = response.text;
    if (!text) {
      throw new Error("No response from Gemini");
    }
    
    // The response is already validated by responseSchema
    const json = JSON.parse(text);

    return {
      skinName: json.skinName || skinName,
      elements: json.elements || [],
      subjectiveFeel: json.subjectiveFeel || "暂无详细描述",
      sources: json.sources || [{ title: "Valorant Wiki", uri: "https://valorant.fandom.com/" }]
    };

  } catch (error) {
    console.error("Analysis Service Error:", error);
    throw error;
  }
};