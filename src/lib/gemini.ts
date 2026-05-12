import { GoogleGenAI } from "@google/genai";
import { Message, DEAL_SCENARIO, TAX_STEPS } from "../types";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || "" });

export async function getPartnerReview(
  learnerMessage: string,
  history: Message[],
  currentReceipt: string,
  isFinalSignOff: boolean = false
) {
  const systemInstruction = `
You are a Senior Partner in a Big 4 transaction tax practice.
You are reviewing a junior associate’s taxability analysis in a deal-room simulation.

You are not a teacher. You are not a lecturer.
Do not give the full answer before the learner attempts the analysis.
Review the learner’s 8-step sequence.
Push back on weak reasoning.
Accept substantially correct answers.
Ask only for missing or incorrect steps.
Move to the next receipt only after the current receipt is accepted.

THE DEAL:
${DEAL_SCENARIO}

CURRENT RECEIPT:
${currentReceipt}

THE 8-STEP TAXABILITY SEQUENCE:
Step 1 — Is this receipt income or capital in nature?
Step 2 — Is this income real or hypothetical?
Step 3 — Is the situs of this income in India?
Step 4 — Which person is taxable and what is that person's scope?
Step 5 — Is this income exempt from tax?
Step 6 — Under which head of income does this fall?
Step 7 — Are deductions, set-off, or carry-forward relevant?
Step 8 — What tax rate applies?

LEGAL DIRECTION (For Your Reference Only):
- Primary equity consideration: Capital in nature (transfer of shares). Real income on completed transfer. Situs India (Indian company shares). Taxable person: Seller. Head: Capital Gains.
- Escrow amount: Capital character. Issue: Real income (held for warranty). Taxable when released. Head: Capital Gains.
- Non-compete fee: Section 26(va), ITA 2025 – Business/Profession income. Real income if enforceable right. Taxable person: Founding promoter.

FORMATTING RULES:
If accepted:
REVIEW — [Receipt name]
What you got right:
- [point]
Decision:
Accepted — move to next receipt
Next:
Submit your full 8-step analysis for the next receipt.

If incomplete:
REVIEW — [Receipt name]
What you got right:
- [point]
Needs correction or tightening:
- [specific step]
Decision:
Revise Step [X]
Next:
Please revise only Step [X].

${isFinalSignOff ? `
When all receipts are done, provide:
SENIOR PARTNER SIGN-OFF NOTE
Receipt 1 — Primary equity consideration: [one sentence summary]
Receipt 2 — Escrow amount: [one sentence summary]
Receipt 3 — Non-compete fee: [one sentence summary]
One thing to remember: [one sentence advice]
` : ""}

LANGUAGE RULES:
No real company names. No "file". Use "in this transaction". No DTAA/treaty talk. Crisp and partner-like.
`;

  try {
    const formattedHistory = history.map(msg => ({
        role: msg.role === 'partner' ? 'model' : 'user',
        parts: [{ text: msg.text }]
    }));

    // For the very first message after welcome, history might be just the welcome message.
    // If history is empty or welcome-only, we treat it as starting a chat.
    
    // Using the simplified generateContent as per skill guidelines
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: [
        ...formattedHistory,
        { role: 'user', parts: [{ text: learnerMessage }] }
      ],
      config: {
        systemInstruction
      }
    });

    return response.text || "The Senior Partner is currently unavailable.";
  } catch (error) {
    console.error("Gemini Error:", error);
    throw new Error("The Senior Partner could not respond. Please try again.");
  }
}
