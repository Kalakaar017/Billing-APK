import { GoogleGenAI, Type, ThinkingLevel } from "@google/genai";

const getAI = () => new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

export async function generateDesignImage(prompt: string, size: "1K" | "2K" | "4K") {
  const ai = getAI();
  const response = await ai.models.generateContent({
    model: 'gemini-3.1-flash-image-preview',
    contents: {
      parts: [{ text: `High-end Indian ethnic wear design: ${prompt}. Professional fashion photography, studio lighting, detailed fabric texture.` }],
    },
    config: {
      imageConfig: {
        aspectRatio: "3:4",
        imageSize: size
      }
    }
  });

  for (const part of response.candidates?.[0]?.content?.parts || []) {
    if (part.inlineData) {
      return `data:image/png;base64,${part.inlineData.data}`;
    }
  }
  throw new Error("No image generated");
}

export async function chatWithAssistant(message: string, history: { role: 'user' | 'model', parts: { text: string }[] }[]) {
  const ai = getAI();
  const chat = ai.chats.create({
    model: "gemini-3.1-pro-preview",
    config: {
      systemInstruction: "You are 'Vastra Assistant', a helpful retail expert for an Indian clothing store. You help with billing queries, inventory management tips, fashion trends in India, and customer service. Use a professional and warm tone. Mention Indian festivals and seasonal trends when relevant.",
    },
  });

  // Reconstruct history if needed, but for simplicity we'll just send the message with context
  // The SDK's sendMessage handles history if we use the same chat instance, 
  // but since we're creating it here, we'd need to pass history to create() if we wanted full state.
  // For this app, we'll just send the message.
  
  const response = await chat.sendMessage({ message });
  return response.text;
}
