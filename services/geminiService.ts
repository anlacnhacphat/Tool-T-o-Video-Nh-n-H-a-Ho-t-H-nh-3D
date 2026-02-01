import { GoogleGenAI } from "@google/genai";
import { PromptSettings, GeneratedPrompt, VoiceType, StyleType, VoiceLanguage } from "../types";
import { MARKER_START, MARKER_END, FORBIDDEN_PATTERNS, TEXT_OVERLAY_HINTS } from "../constants";

const getClient = () => {
  const apiKey = process.env.API_KEY;
  if (!apiKey) throw new Error("API Key not found in environment variables.");
  return new GoogleGenAI({ apiKey });
};

// Map VoiceType to English descriptions
const VOICE_MAP: Record<string, string> = {
    [VoiceType.MALE_YOUNG]: "Young Male",
    [VoiceType.FEMALE_YOUNG]: "Young Female",
    [VoiceType.NEUTRAL]: "Neutral"
};

// Helper: Map VoiceLanguage to Prompt Name
const getLanguagePromptName = (lang: VoiceLanguage): string => {
    switch (lang) {
        case VoiceLanguage.ENGLISH: return "ENGLISH";
        case VoiceLanguage.CHINESE: return "CHINESE (Mandarin)";
        case VoiceLanguage.JAPANESE: return "JAPANESE";
        case VoiceLanguage.KOREAN: return "KOREAN";
        case VoiceLanguage.FRENCH: return "FRENCH";
        case VoiceLanguage.GERMAN: return "GERMAN";
        case VoiceLanguage.SPANISH: return "SPANISH";
        case VoiceLanguage.VIETNAMESE: 
        default: return "VIETNAMESE";
    }
};

// Helper: Convert File to Base64 Part
const fileToPart = async (file: File) => {
    return new Promise<{ inlineData: { data: string; mimeType: string } }>((resolve, reject) => {
        const reader = new FileReader();
        reader.onloadend = () => {
            const base64String = (reader.result as string).split(',')[1];
            resolve({
                inlineData: {
                    data: base64String,
                    mimeType: file.type,
                },
            });
        };
        reader.onerror = reject;
        reader.readAsDataURL(file);
    });
};

// --- Shared Logic ---

const SYSTEM_INSTRUCTION = `
You are an expert Director for Viral TikTok 3D Animations (Veo3), specializing in "Living Objects" (Mascots).

*** CRITICAL RULE: TRUE PERSONIFICATION ***
You must create **"Living Objects"**, NOT "Mutant Humans".
1.  **SHAPE PRIORITY**: The object MUST retain its original biological/physical shape 100%.
    -   *Kidney* = BEAN SHAPE.
    -   *Liver* = WEDGE/TRIANGULAR SHAPE.
    -   *Fat Cell* = ROUND YELLOW BLOB.
2.  **NO HUMAN HEADS**: Do NOT give the object a forehead, human cheeks, human chin, or human neck. Do NOT shape the object like a skull.
3.  **FACE PLACEMENT**: The Eyes and Mouth are simply **animated textures on the surface** of the object.
4.  **SCALE**: These are SMALL, microscopic, or handheld objects. They are NOT giant monsters.

*** STRICT OUTPUT FORMAT ***
For each generated item, you must output a SINGLE block of text following this EXACT template.

**LANGUAGE RULES**:
1. **ALL VISUALS (Style, Character, Anatomy, Face, ENVIRONMENT)**: MUST be in **ENGLISH**.
2. **DIALOGUE**: MUST be in the **TARGET LANGUAGE** (Vietnamese, English, Chinese, Japanese, etc. as requested).

**TEMPLATE STRUCTURE**:
Style: High-End 3D Commercial Animation (Unreal Engine 5). Character: [English description: Name, Accurate Biological Shape, Realistic Material/Texture. STRICTLY RETAIN OBJECT SHAPE]. Anatomy: [English description: Tiny, thin stick-like arms and legs (optional)]. Face: [English description: Large 3D expressive eyes and a simple animated mouth placed directly on the object's surface. NO NOSE. NO HUMAN CHIN]. Composition: Macro photography, shallow depth of field (Bokeh). The object looks small and cute. Environment: [ENGLISH description: Translate user's context to English. Describe lighting, atmosphere, background textures. E.g., "Inside a dark vein" or "On a dusty desk"]. Dialogue (Voice: [English Type], Tone: [English Type], Speed: [English Type]): "[SCRIPT IN TARGET LANGUAGE HERE]" Negative: human head shape, human nose, human ears, human chin, human neck, human skin texture, grotesque, mutant, morphing, text, watermark.

*** WRAPPER ***
Wrap each prompt like this:
${MARKER_START} [Vietnamese Item Name] ||| [The Prompt Content matches the Template above] ${MARKER_END}
`;

const validateContent = (content: string, language: VoiceLanguage): { isValid: boolean; issues: string[] } => {
  const issues: string[] = [];

  FORBIDDEN_PATTERNS.forEach((pattern) => { if (pattern.test(content)) {} });

  TEXT_OVERLAY_HINTS.forEach(pattern => {
    if (pattern.test(content)) {
      issues.push(`Phát hiện gợi ý chèn chữ: ${pattern.source}`);
    }
  });

  if (/two characters/i.test(content) || /secondary character/i.test(content)) {
    issues.push("Có vẻ chứa nhiều hơn 1 nhân vật.");
  }

  // Check for Dialogue section
  const dialogueMatch = content.match(/Dialogue.*?:(.*?)(Negative|$)/si);
  if (dialogueMatch) {
    const dialogue = dialogueMatch[1].trim();
    if (!/Speed:|Tone:|Voice:/i.test(content)) {
        issues.push("Thiếu mô tả giọng đọc chi tiết (Tone, Speed).");
    }
    
    // Check Language
    if (language === VoiceLanguage.VIETNAMESE) {
        if (!/[àáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]/i.test(dialogue)) {
            issues.push("Thoại có vẻ không phải tiếng Việt.");
        }
    } else if (language === VoiceLanguage.ENGLISH) {
        // Simple heuristic for English: mostly ASCII and no Vietnamese tones
        if (/[àáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]/i.test(dialogue)) {
             issues.push("Thoại có vẻ chứa tiếng Việt trong khi đang chọn Tiếng Anh.");
        }
    }
    // For other languages, strict validation is skipped to avoid false positives with foreign scripts
  } else {
    if (!content.includes('Dialogue')) {
        issues.push("Thiếu thoại.");
    }
  }

  return { isValid: issues.length === 0, issues };
};

const parseResponse = (text: string, language: VoiceLanguage): GeneratedPrompt[] => {
  const parts = text.split(MARKER_START);
  const prompts: GeneratedPrompt[] = [];
  
  for (let i = 1; i < parts.length; i++) {
    const raw = parts[i];
    const rawContent = raw.split(MARKER_END)[0].trim();
    
    if (rawContent) {
        let itemName = `Item ${i}`;
        let content = rawContent;

        if (rawContent.includes('|||')) {
            const splitParts = rawContent.split('|||');
            itemName = splitParts[0].trim();
            content = splitParts.slice(1).join('|||').trim();
        }

        content = content.replace(/\*\*/g, '').replace(/\n/g, ' ').replace(/\s+/g, ' '); 
        const validation = validateContent(content, language);
        
        prompts.push({
            id: crypto.randomUUID(),
            content: content,
            item: itemName,
            isValid: validation.isValid,
            issues: validation.issues
        });
    }
  }
  return prompts;
};

// --- Text to Prompt Logic ---

const buildUserPrompt = (settings: PromptSettings): string => {
  const customItemsList = settings.customItems 
    ? settings.customItems.split(/,|;/).map(i => i.trim()).filter(i => i)
    : [];
  
  const contentCount = settings.count;
  const totalCount = contentCount + 1; // Formula: User Count + 1 (Last one is CTA)

  let itemInstruction = "";
  if (customItemsList.length > 0) {
      itemInstruction = `Target Items (generate 1 prompt for each): ${customItemsList.join(', ')}.`;
  } else {
      itemInstruction = `
      Brainstorm ${contentCount} distinct items based on topic "${settings.topic}".
      The items can be Foods, Daily Objects, Body Parts (organs), or Nature elements depending on the topic.
      `;
  }

  const baseVoice = VOICE_MAP[settings.voice] || "Young Male";
  const targetLanguage = getLanguagePromptName(settings.voiceLanguage);
  
  let dialogueInstruction = "";
  if (targetLanguage === "ENGLISH") {
     dialogueInstruction = "ENGLISH, natural, funny, sassy/complaining. Use slang if appropriate.";
     if (settings.style === StyleType.EDUCATIONAL) {
         dialogueInstruction = "ENGLISH, fun & energetic. MUST include 1 nutritional fact.";
     }
  } else if (targetLanguage === "VIETNAMESE") {
     dialogueInstruction = "VIETNAMESE, natural, funny, slightly aggressive or complaining/sassy.";
     if (settings.style === StyleType.EDUCATIONAL) {
         dialogueInstruction = "VIETNAMESE, fun & energetic. MUST include 1 nutritional fact.";
     }
  } else {
     // Generic instruction for other languages
     dialogueInstruction = `${targetLanguage}, natural, funny, sassy/complaining.`;
     if (settings.style === StyleType.EDUCATIONAL) {
         dialogueInstruction = `${targetLanguage}, fun & energetic. MUST include 1 nutritional fact.`;
     }
  }

  return `
Task: Generate ${totalCount} Veo3 Prompts.
Input Topic: "${settings.topic}".
User's Preferred Context (Vietnamese): "${settings.context || "Tự nghĩ bối cảnh phù hợp"}".
Style: ${settings.style}.
Base Voice: ${baseVoice}.

${itemInstruction}

**MANDATORY STRUCTURE**:
1.  **Prompts 1 to ${contentCount}**: Generate standard viral content scripts based on the topic.
2.  **Prompt ${totalCount} (THE LAST PROMPT)**:
    -   **TYPE**: CALL TO ACTION (CTA/Outro).
    -   **CHARACTER**: **MUST REUSE** one of the characters generated in Prompts 1 to ${contentCount} (Choose the most charismatic one). DO NOT invent a new character.
    -   **DIALOGUE**: The character explicitly calls for action based on the Topic "${settings.topic}". 
        -   *Logic*: If Topic is "Health/Liver", say something like "Follow me to protect your liver!". If Topic is "Study", say "Subscribe for better grades!".
    -   **ACTION**: Character waves, smiles, or points to the screen (simulated subscribe button).

**REQUIREMENTS**:
1. **TRANSLATION**: You must translate the User's Context into a detailed **ENGLISH** Environment description.
2. **VISUALS**: All visual descriptions (Character, Face, Environment) must be in **ENGLISH**.
3. **DIALOGUE**: Script must be in **${targetLanguage}**.
4. Dialogue Style: ${dialogueInstruction}
`;
};

export const generateVeoPrompts = async (settings: PromptSettings): Promise<GeneratedPrompt[]> => {
    const ai = getClient();
    const model = ai.models;
    const modelName = 'gemini-3-flash-preview';

    const prompt = buildUserPrompt(settings);

    try {
        const response = await model.generateContent({
            model: modelName,
            contents: [
                { role: 'user', parts: [{ text: SYSTEM_INSTRUCTION + "\n\n" + prompt }] }
            ]
        });

        const text = response.text || '';
        return parseResponse(text, settings.voiceLanguage);

    } catch (error) {
        console.error("Gemini API Error:", error);
        throw error;
    }
};

// --- Video to Prompt Logic ---

export const generatePromptsFromVideo = async (file: File, settings: PromptSettings): Promise<GeneratedPrompt[]> => {
    const ai = getClient();
    const model = ai.models;
    const modelName = 'gemini-3-flash-preview'; 

    const videoPart = await fileToPart(file);
    const baseVoice = VOICE_MAP[settings.voice] || "Young Male";
    const targetLanguage = getLanguagePromptName(settings.voiceLanguage);

    let dialogueInstruction = "";
    if (targetLanguage === "ENGLISH") {
       dialogueInstruction = "ENGLISH, natural, funny, sassy/complaining.";
       if (settings.style === StyleType.EDUCATIONAL) {
           dialogueInstruction = "ENGLISH, fun & energetic. Include 1 nutritional fact.";
       }
    } else if (targetLanguage === "VIETNAMESE") {
       dialogueInstruction = "VIETNAMESE, natural, funny, sassy/complaining.";
       if (settings.style === StyleType.EDUCATIONAL) {
           dialogueInstruction = "VIETNAMESE, fun & energetic. Include 1 nutritional fact.";
       }
    } else {
       dialogueInstruction = `${targetLanguage}, natural, funny, sassy/complaining.`;
       if (settings.style === StyleType.EDUCATIONAL) {
           dialogueInstruction = `${targetLanguage}, fun & energetic. Include 1 nutritional fact.`;
       }
    }

    // STRICT FORENSIC PROMPT
    const videoAnalysisPrompt = `
    *** VIDEO FORENSIC ANALYSIS MODE ***
    
    Step 1: **LOOK AT THE PIXELS**. Identify the BIOLOGICAL SHAPE.
    - Is it a Kidney? It MUST be Bean-shaped.
    - Is it a Liver? It MUST be Wedge-shaped.
    - Is it a Fat Cell? It MUST be a Yellow Blob.
    
    Step 2: **EXTRACT VISUAL DNA**.
    - Texture: Is it shiny? Is it bumpy? Is it slimy?
    - Color: Exact RGB vibe (Dark Red? Yellowish?).
    
    Step 3: **GENERATE PROMPTS**.
    - Create exactly **${settings.count}** prompts.
    - **CRITICAL**: The generated prompt must describe the object as **SMALL** and **CUTE**. Use "Macro photography".
    - **STYLE**: Uniform "High-End 3D Commercial Animation".

    **LANGUAGE SETTINGS**:
    - **VISUALS** (Character, Environment, Face): Write in **ENGLISH**.
        - Translate user's context "${settings.context || 'Inside the body'}" to English.
    - **DIALOGUE**: Write in **${targetLanguage}** (Style: ${dialogueInstruction}).

    **OUTPUT**:
    Strictly follow the ${MARKER_START} ... ${MARKER_END} template format.
    `;

    try {
        const response = await model.generateContent({
            model: modelName,
            contents: [
                { 
                    role: 'user', 
                    parts: [
                        videoPart, 
                        { text: SYSTEM_INSTRUCTION + "\n\n" + videoAnalysisPrompt }
                    ] 
                }
            ]
        });

        const text = response.text || '';
        return parseResponse(text, settings.voiceLanguage);
    } catch (error) {
        console.error("Gemini Video Analysis Error:", error);
        throw error;
    }
};

export const generateContextSuggestions = async (topic: string, customItems: string): Promise<string[]> => {
  const ai = getClient();
  const model = ai.models;
  
  const prompt = `
    Analyze Topic: "${topic}".
    Task: List 5 Environments in VIETNAMESE (for user selection).
    
    **INTELLIGENT LOGIC**:
    - **IF** the topic is about Internal Body Parts (Organ, Cell, Disease, Health warning), the environments **MUST BE INTERNAL** (e.g., "Bên trong dạ dày", "Trong lòng mạch máu", "Bề mặt gan sần sùi", "Không gian tối tăm trong ruột").
    - **IF** the topic is about Food/Objects/Daily Life, use realistic external settings (e.g., "Bàn ăn bừa bộn", "Tủ lạnh").
    
    CONSTRAINTS:
    1. RETURN ONLY THE LIST. NO introductory text.
    2. NO numbering.
    3. Keep concise (max 10 words).
  `;

  try {
      const response = await model.generateContent({
          model: 'gemini-3-flash-preview',
          contents: [{ role: 'user', parts: [{ text: prompt }] }]
      });
      const text = response.text || '';
      return text.split('\n')
        .map(line => line.trim().replace(/^[-*•0-9.]+\s*/, '')) // Remove bullets/numbers
        .filter(line => line.length > 0 && !line.toLowerCase().includes("dưới đây là") && !line.toLowerCase().includes("here are"));
  } catch (error) {
      console.error("Context Suggestion Error:", error);
      return [];
  }
};

export const generateCharacterSuggestions = async (topic: string, count: number): Promise<string> => {
    const ai = getClient();
    const model = ai.models;
    
    const prompt = `
      Topic: "${topic}"
      Task: Suggest ${count} specific characters or objects that fit this topic for a 3D mascot video.
      Rule: Return ONLY a comma-separated list of items in Vietnamese. Do not number them. No intro text.
      Example: "Quả táo đỏ, Củ cà rốt, Bông cải xanh, Dạ dày, Tế bào mỡ"
    `;
  
    try {
        const response = await model.generateContent({
            model: 'gemini-3-flash-preview',
            contents: [{ role: 'user', parts: [{ text: prompt }] }]
        });
        return response.text?.trim() || '';
    } catch (error) {
        console.error("Character Suggestion Error:", error);
        return "";
    }
  };