function cleanText(value: string, label: string, maxLength = 240): string {
  const clean = value.trim().replace(/\s+/g, " ");
  if (!clean) {
    throw new Error(`${label} is required.`);
  }
  if (clean.length > maxLength) {
    throw new Error(`${label} must be ${maxLength} characters or fewer.`);
  }
  return clean;
}

function cleanParagraph(value: string, label: string, maxLength = 2000): string {
  const clean = value.trim().replace(/[ \t]+/g, " ").replace(/\n{3,}/g, "\n\n");
  if (!clean) {
    throw new Error(`${label} is required.`);
  }
  if (clean.length > maxLength) {
    throw new Error(`${label} must be ${maxLength} characters or fewer.`);
  }
  return clean;
}

function validateIsoDate(value: string, label: string): string {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    throw new Error(`${label} must be a valid date.`);
  }
  const parsed = new Date(`${value}T00:00:00.000Z`);
  if (Number.isNaN(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== value) {
    throw new Error(`${label} must be a valid date.`);
  }
  return value;
}

function dateLabel(iso: string): string {
  const months = [
    "January", "February", "March", "April", "May", "June",
    "July", "August", "September", "October", "November", "December",
  ];
  const [year, month, day] = iso.split("-").map(Number);
  return `${day} ${months[month - 1]} ${year}`;
}

function validateAmount(value: number, label: string): number {
  if (!Number.isFinite(value) || value <= 0) {
    throw new Error(`${label} must be greater than zero.`);
  }
  return value;
}

const FOOTER =
  "---\n*Template only, not legal advice. Have a qualified lawyer review before signing or sending.*";

export type PowerOfAttorneyType = "general" | "special" | "medical";

export interface PowerOfAttorneyInput {
  principalName: string;
  agentName: string;
  jurisdiction: string;
  effectiveDate: string;
  powerType: PowerOfAttorneyType;
  specificPowers?: string;
  expiryDate?: string;
}

export function generatePowerOfAttorney(input: PowerOfAttorneyInput): string {
  const principal = cleanText(input.principalName, "Principal name");
  const agent = cleanText(input.agentName, "Agent name");
  const jurisdiction = cleanText(input.jurisdiction, "Jurisdiction", 120);
  const effectiveDate = validateIsoDate(input.effectiveDate, "Effective date");
  let expiry: string | null = null;
  if (input.expiryDate && input.expiryDate.trim()) {
    expiry = validateIsoDate(input.expiryDate, "Expiry date");
    if (expiry < effectiveDate) {
      throw new Error("Expiry date cannot be before the effective date.");
    }
  }
  const type = input.powerType;
  if (type !== "general" && type !== "special" && type !== "medical") {
    throw new Error("Choose a general, special or medical power of attorney.");
  }
  let powers: string;
  let title: string;
  if (type === "general") {
    title = "General Power of Attorney";
    powers =
      "To manage my financial and business affairs, including operating bank accounts, signing documents, buying or selling property, managing investments, handling tax filings and engaging professional advisers on my behalf.";
  } else if (type === "medical") {
    title = "Medical Power of Attorney";
    powers =
      "To make healthcare decisions for me if I cannot communicate them, including consenting to or refusing medical treatment, accessing my medical records, selecting care providers and arranging admission or discharge from a healthcare facility.";
  } else {
    title = "Special Power of Attorney";
    powers = cleanParagraph(
      input.specificPowers ?? "",
      "Specific powers for a special power of attorney",
      1200
    );
  }
  const limit =
    type === "medical"
      ? "The agent may not consent to euthanasia, organ donation or any treatment that is prohibited by applicable law, and must act consistently with my known wishes and best interests."
      : "The agent may not make gifts of my property, change my will, create or amend a trust, or delegate these powers to another person without my prior written consent.";
  const duration = expiry
    ? `This power of attorney takes effect on ${dateLabel(effectiveDate)} and expires on ${dateLabel(expiry)}, unless I revoke it earlier in writing.`
    : `This power of attorney takes effect on ${dateLabel(effectiveDate)} and remains in force until I revoke it in writing, subject to any mandatory expiry or registration rule under the law of ${jurisdiction}.`;

  return `# ${title}

**Effective date:** ${dateLabel(effectiveDate)}

**Principal:** ${principal}

**Agent (Attorney-in-Fact):** ${agent}

**Governing law:** ${jurisdiction}

## 1. Appointment
I, ${principal}, appoint ${agent} as my attorney-in-fact to act on my behalf with the authority described below.

## 2. Powers Granted
${powers}

## 3. Limits on Authority
${limit}

## 4. Duration
${duration}

## 5. Revocation
I may revoke this power of attorney at any time by giving written notice to the agent and to any third party that has relied on it. Revocation does not affect acts already taken in good faith under this document.

## 6. Reliance by Third Parties
A third party may rely on a copy of this document unless it has actual notice that the document has been revoked or that the agent's authority has ended.

## 7. Governing Law
This power of attorney is governed by the laws applicable in ${jurisdiction}.

**Signed by the Principal:**

${principal}

Signature: __________________________  Date: ____________

**Accepted by the Agent:**

${agent}

Signature: __________________________  Date: ____________

${FOOTER}
`;
}

export interface LastWillInput {
  testatorName: string;
  testatorAddress?: string;
  executorName: string;
  beneficiaryName: string;
  relationship: string;
  bequest: string;
  jurisdiction: string;
  date: string;
}

export function generateLastWill(input: LastWillInput): string {
  const testator = cleanText(input.testatorName, "Testator name");
  const address = input.testatorAddress?.trim()
    ? cleanText(input.testatorAddress, "Testator address", 300)
    : "";
  const executor = cleanText(input.executorName, "Executor name");
  const beneficiary = cleanText(input.beneficiaryName, "Beneficiary name");
  const relationship = cleanText(input.relationship, "Relationship", 80);
  const bequest = cleanParagraph(input.bequest, "Bequest", 800);
  const jurisdiction = cleanText(input.jurisdiction, "Jurisdiction", 120);
  const date = validateIsoDate(input.date, "Date");
  const residence = address ? `, residing at ${address},` : "";

  return `# Last Will and Testament of ${testator}

I, ${testator}${residence} declare this to be my last will and testament. I revoke all earlier wills and codicils and intend this document to dispose of my estate on my death.

## 1. Payment of Debts and Expenses
My executor shall first pay my legally enforceable debts, funeral expenses and the costs of administering my estate, to the extent permitted by law.

## 2. Appointment of Executor
I appoint ${executor} as the executor of this will. If ${executor} cannot or will not act, my estate may be administered by an alternate executor appointed in writing or by a court under applicable law.

## 3. Specific Bequest
I give ${bequest} to ${beneficiary}, who is my ${relationship}, if ${beneficiary} survives me by thirty days. If ${beneficiary} does not survive me, this gift fails and falls into my residuary estate.

## 4. Residuary Estate
I give the rest of my estate, after payment of debts, expenses and the bequest above, to ${beneficiary} if ${beneficiary} survives me. Otherwise, my residuary estate shall pass according to the intestacy laws of ${jurisdiction}.

## 5. General Provisions
This will is governed by the laws of ${jurisdiction}. If any provision is held invalid, the remaining provisions continue in effect. A beneficiary who challenges this will forfeits their gift to the extent permitted by law.

## 6. Execution
I sign this will on ${dateLabel(date)} in the presence of two witnesses, who are both present at the same time, who see me sign and who sign below at my request. I declare this document to be my last will and testament.

Testator: ${testator}

Signature: __________________________  Date: ____________

Witness 1 name: ____________________  Signature: ____________________  Date: ____________

Witness 2 name: ____________________  Signature: ____________________  Date: ____________

${FOOTER}
`;
}

export interface AffidavitInput {
  deponentName: string;
  relationName: string;
  address: string;
  purpose: string;
  facts: string;
  place: string;
  date: string;
}

export function generateAffidavit(input: AffidavitInput): string {
  const deponent = cleanText(input.deponentName, "Deponent name");
  const relation = cleanText(input.relationName, "Parent or spouse name");
  const address = cleanText(input.address, "Address", 400);
  const purpose = cleanText(input.purpose, "Purpose", 240);
  const facts = cleanParagraph(input.facts, "Facts", 3000);
  const place = cleanText(input.place, "Place", 120);
  const date = validateIsoDate(input.date, "Date");
  const factualParagraphs = facts
    .split(/\n{2,}/)
    .map((paragraph) => paragraph.replace(/\s*\n\s*/g, " ").trim())
    .filter(Boolean);
  let clauseNumber = 1;
  const numberedFacts = factualParagraphs
    .map((paragraph) => `${clauseNumber++}. ${paragraph}`)
    .join("\n\n");
  const purposeClause = clauseNumber;

  return `# Affidavit for ${purpose}

I, ${deponent}, son/daughter/spouse of ${relation}, residing at ${address}, do hereby solemnly affirm and state on oath as follows:

${numberedFacts}

${purposeClause}. I make this affidavit for the purpose of ${purpose}.

${purposeClause + 1}. The contents of this affidavit are true and correct to the best of my knowledge and belief. Nothing material has been concealed and no part of this affidavit is false.

**Solemnly affirmed at** ${place} **on** ${dateLabel(date)}.

Deponent: ${deponent}

Signature: __________________________

**Before me (Notary Public / Oath Commissioner):**

Signature: __________________________  Seal: ____________

${FOOTER}
`;
}

export interface PartnershipAgreementInput {
  firmName: string;
  partnerAName: string;
  partnerBName: string;
  businessNature: string;
  jurisdiction: string;
  startDate: string;
  capitalA: number;
  capitalB: number;
  profitShareAPercent: number;
}

export function generatePartnershipAgreement(input: PartnershipAgreementInput): string {
  const firm = cleanText(input.firmName, "Firm name");
  const partnerA = cleanText(input.partnerAName, "First partner name");
  const partnerB = cleanText(input.partnerBName, "Second partner name");
  const business = cleanParagraph(input.businessNature, "Business nature", 400);
  const jurisdiction = cleanText(input.jurisdiction, "Jurisdiction", 120);
  const startDate = validateIsoDate(input.startDate, "Start date");
  const capitalA = validateAmount(input.capitalA, "First partner's capital");
  const capitalB = validateAmount(input.capitalB, "Second partner's capital");
  const shareA = input.profitShareAPercent;
  if (!Number.isFinite(shareA) || shareA <= 0 || shareA >= 100) {
    throw new Error("First partner's profit share must be greater than 0 and less than 100%.");
  }
  const shareB = Math.round((100 - shareA) * 100) / 100;
  const totalCapital = capitalA + capitalB;
  const money = (value: number) =>
    value.toLocaleString("en-IN", { maximumFractionDigits: 2, minimumFractionDigits: 0 });

  return `# Partnership Agreement

This Partnership Agreement is made on ${dateLabel(startDate)} between ${partnerA} and ${partnerB} (together, the "Partners") to carry on business as ${firm}.

## 1. Name and Business
The Partners shall carry on the business of ${business} under the name and style of ${firm}.

## 2. Place and Commencement
The partnership begins on ${dateLabel(startDate)} and operates at will unless terminated under this Agreement. The principal place of business shall be within ${jurisdiction}.

## 3. Capital Contributions
${partnerA} contributes ${money(capitalA)} and ${partnerB} contributes ${money(capitalB)}, for total initial capital of ${money(totalCapital)}. Additional capital may be contributed only with the written consent of both Partners.

## 4. Profit and Loss Sharing
Profits and losses shall be shared in the ratio ${shareA}% to ${partnerA} and ${shareB}% to ${partnerB}. Profits shall be distributed after payment of business expenses and reasonable reserves agreed by the Partners.

## 5. Management and Decisions
Both Partners shall take part in the management of the firm and may bind it in the ordinary course of business. Ordinary decisions require mutual consent. Decisions outside the ordinary course, including borrowing, admitting a new partner, disposing of business assets or changing the nature of the business, require the written consent of both Partners.

## 6. Banking and Accounts
All partnership funds shall be deposited in a bank account in the name of ${firm}. The Partners shall keep proper books of account at the principal place of business, open to inspection by either Partner.

## 7. Restrictions on Partners
A Partner shall not, without the other Partner's written consent, withdraw capital, pledge firm credit, lend firm money, enter into a competing business or assign their share in the firm. A Partner shall not be liable for the acts of the other Partner done outside the scope of the business.

## 8. Admission, Retirement and Dissolution
No new partner may be admitted without the written consent of both Partners. A Partner may retire by giving thirty days' written notice. On retirement, death or incapacity of a Partner, the firm may continue with the remaining Partner or be wound up as agreed. On dissolution, assets shall be applied first to creditors, then to repayment of capital contributions, and the balance shared in the profit-sharing ratio.

## 9. Dispute Resolution and Governing Law
The Partners shall first attempt to resolve disputes through good-faith discussion. If unresolved, disputes shall be referred to arbitration or the competent courts in ${jurisdiction}, as permitted by applicable law. This Agreement is governed by the laws of ${jurisdiction}.

## 10. Signatures
${partnerA}: __________________________  Date: ____________

${partnerB}: __________________________  Date: ____________

${FOOTER}
`;
}

export type LlcManagement = "member" | "manager";

export interface LlcOperatingAgreementInput {
  llcName: string;
  jurisdiction: string;
  member1Name: string;
  member2Name: string;
  member1Percent: number;
  managementType: LlcManagement;
  effectiveDate: string;
}

export function generateLlcOperatingAgreement(
  input: LlcOperatingAgreementInput
): string {
  const llc = cleanText(input.llcName, "LLC name");
  const jurisdiction = cleanText(input.jurisdiction, "State or jurisdiction", 120);
  const member1 = cleanText(input.member1Name, "First member name");
  const member2 = cleanText(input.member2Name, "Second member name");
  const effectiveDate = validateIsoDate(input.effectiveDate, "Effective date");
  if (
    !Number.isFinite(input.member1Percent) ||
    input.member1Percent <= 0 ||
    input.member1Percent >= 100
  ) {
    throw new Error("First member's ownership must be greater than 0 and less than 100%.");
  }
  const share1 = Math.round(input.member1Percent * 100) / 100;
  const share2 = Math.round((100 - share1) * 100) / 100;
  if (input.managementType !== "member" && input.managementType !== "manager") {
    throw new Error("Choose member-managed or manager-managed.");
  }
  const isMemberManaged = input.managementType === "member";
  const managementClause = isMemberManaged
    ? `The Company is member-managed. ${member1} and ${member2} are the managing members and have authority to manage the day-to-day business and affairs of the Company.`
    : `The Company is manager-managed. A manager appointed by the Members has authority to manage the day-to-day business and affairs of the Company. Members do not participate in day-to-day management solely by reason of being Members.`;

  return `# Operating Agreement of ${llc}

This Operating Agreement is effective on ${dateLabel(effectiveDate)} and is adopted by the Members of ${llc}, a limited liability company formed under the laws of ${jurisdiction}.

## 1. Formation and Purpose
The Company was formed as a limited liability company under the laws of ${jurisdiction}. Its purpose is to engage in any lawful business activity, and its principal office shall be at a location determined by the Members.

## 2. Members and Ownership
The Members and their ownership interests are:

- ${member1}: ${share1}%
- ${member2}: ${share2}%

## 3. Capital Contributions
The Members shall contribute the capital and property recorded in the Company's books as agreed by them. A Member is not obligated to make additional contributions unless the Members agree in writing.

## 4. Allocations and Distributions
Net profits and losses shall be allocated to the Members in proportion to their ownership interests. Distributions shall be made at times and in amounts determined by the Members, subject to applicable law and the Company's obligations to creditors.

## 5. Management
${managementClause}

## 6. Voting and Major Decisions
Members vote in proportion to their ownership interests unless otherwise stated. The following actions require the approval of Members holding a majority of ownership interests: admitting a new member, issuing additional interests, borrowing materially, selling substantially all assets, merging or dissolving the Company, or amending this Agreement.

## 7. Books, Records and Tax
The Company shall maintain complete books and records at its principal office and shall furnish the Members with information reasonably necessary for tax reporting. The Members shall cause the Company to file all required tax returns and elect a tax classification if appropriate.

## 8. Transfers and Admission of Members
No Member may sell, assign or encumber an ownership interest without the written consent of the other Member, except as required by law. A transferee may become a Member only with the approval required under Section 6.

## 9. Dissolution
The Company shall dissolve on the written consent of all Members or on the occurrence of an event required by applicable law. On dissolution, assets shall be applied first to creditors and liabilities, then to the Members in accordance with their positive capital account balances and remaining distributions.

## 10. Governing Law
This Agreement is governed by the laws of ${jurisdiction}, and the Members consent to the jurisdiction of its courts for disputes arising under this Agreement.

## 11. Signatures
${member1}: __________________________  Date: ____________

${member2}: __________________________  Date: ____________

${FOOTER}
`;
}

export type CeaseDesistIssue =
  | "copyright"
  | "trademark"
  | "harassment"
  | "defamation"
  | "breach";

export interface CeaseDesistInput {
  senderName: string;
  senderAddress: string;
  recipientName: string;
  recipientAddress: string;
  issueType: CeaseDesistIssue;
  conduct: string;
  demand: string;
  responseDays: number;
  date: string;
  jurisdiction?: string;
}

const ISSUE_LABELS: Record<CeaseDesistIssue, string> = {
  copyright: "Copyright Infringement",
  trademark: "Trademark Infringement",
  harassment: "Harassment",
  defamation: "Defamation",
  breach: "Breach of Obligation",
};

const ISSUE_ASSERTIONS: Record<CeaseDesistIssue, string> = {
  copyright:
    "The conduct described above appears to reproduce, distribute or display material protected by copyright without authorization from the copyright owner.",
  trademark:
    "The conduct described above appears to use a name, logo or mark in a way that is likely to confuse consumers or dilute rights in a protected mark.",
  harassment:
    "The conduct described above is unwelcome, repeated or threatening and must stop immediately.",
  defamation:
    "The statements described above appear to be false and damaging to my reputation, and they should be retracted.",
  breach:
    "The conduct described above appears to breach obligations owed to me, and I require it to stop.",
};

export function generateCeaseAndDesist(input: CeaseDesistInput): string {
  const sender = cleanText(input.senderName, "Sender name");
  const senderAddress = cleanText(input.senderAddress, "Sender address", 400);
  const recipient = cleanText(input.recipientName, "Recipient name");
  const recipientAddress = cleanText(input.recipientAddress, "Recipient address", 400);
  const issue = input.issueType;
  const issueLabel = ISSUE_LABELS[issue];
  if (!issueLabel) {
    throw new Error("Choose a valid issue type.");
  }
  const conduct = cleanParagraph(input.conduct, "Description of the conduct", 1500);
  const demand = cleanParagraph(input.demand, "Demand", 800);
  const days = input.responseDays;
  if (!Number.isInteger(days) || days < 1 || days > 60) {
    throw new Error("Response period must be a whole number between 1 and 60 days.");
  }
  const date = validateIsoDate(input.date, "Date");
  const jurisdiction = input.jurisdiction?.trim()
    ? cleanText(input.jurisdiction, "Jurisdiction", 120)
    : "";
  const governing = jurisdiction
    ? `This letter is governed by the laws applicable in ${jurisdiction} and does not waive any rights or remedies available to me.`
    : "This letter does not waive any rights or remedies available to me.";

  return `${dateLabel(date)}

**Via email and/or courier**

${recipient}
${recipientAddress}

**Re: Cease and Desist — ${issueLabel}**

Dear ${recipient},

I, ${sender}, of ${senderAddress}, write regarding ${conduct}

${ISSUE_ASSERTIONS[issue]}

I demand that you:
1. immediately cease and desist from the conduct described above;
2. ${demand}; and
3. confirm in writing within ${days} days of the date of this letter that you have complied with these demands.

If you fail to comply within the period stated above, I may pursue any legal or equitable remedies available to me, including seeking injunctive relief and recovering damages and costs, without further notice.

This letter is a formal demand and is sent without prejudice to my rights. ${governing}

Yours sincerely,

${sender}

Signature: __________________________

${FOOTER}
`;
}
