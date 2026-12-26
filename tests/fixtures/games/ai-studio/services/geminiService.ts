import { GoogleGenAI, Type } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY || "PUT_THE_KEY_HERE" });

export async function closingLine(score: number): Promise<string> {
  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: `One short line for a player who scored ${score}.`,
      config: { responseMimeType: 'application/json', responseSchema: { type: Type.OBJECT, properties: { line: { type: Type.STRING } } } },
    });
    return JSON.parse(response.text).line;
  } catch (error) {
    return score > 4 ? 'Quick hands.' : 'Warm up and go again.';
  }
}
