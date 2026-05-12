export interface Message {
  role: 'partner' | 'associate';
  text: string;
  timestamp: number;
}

export interface Receipt {
  id: number;
  name: string;
  description: string;
}

export interface SimulationState {
  currentReceiptIndex: number;
  acceptedReceipts: number[];
  chatMessages: Message[];
  isStarted: boolean;
  isComplete: boolean;
  isLoading: boolean;
  errorMessage: string | null;
}

export const TAX_STEPS = [
  "Step 1 — Is this receipt income or capital in nature?",
  "Step 2 — Is this income real or hypothetical?",
  "Step 3 — Is the situs of this income in India?",
  "Step 4 — Which person is taxable and what is that person's scope?",
  "Step 5 — Is this income exempt from tax?",
  "Step 6 — Under which head of income does this fall?",
  "Step 7 — Are deductions, set-off, or carry-forward relevant?",
  "Step 8 — What tax rate applies?"
];

export const DEAL_SCENARIO = "A private equity fund acquires 74% of an Indian manufacturing company from its promoter family. Consideration: ₹180 crore primary equity payment, ₹20 crore held in escrow for 18 months pending warranty claims, ₹15 crore non-compete fee payable over 3 years to the founding promoter. Tax Year 2026-27.";

export const RECEIPTS: Receipt[] = [
  { id: 0, name: "Primary equity consideration", description: "₹180 crore primary equity payment for 74% stake acquisition." },
  { id: 1, name: "Escrow amount", description: "₹20 crore held in escrow for 18 months pending warranty claims." },
  { id: 2, name: "Non-compete fee", description: "₹15 crore non-compete fee payable over 3 years to the founding promoter." }
];
