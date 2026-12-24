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

function validateEmail(value: string): string {
  const email = cleanText(value, "Contact email", 160);
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new Error("Enter a valid contact email address.");
  }
  return email;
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

export interface NdaInput {
  agreementType: "mutual" | "one-way";
  disclosingParty: string;
  receivingParty: string;
  effectiveDate: string;
  termYears: number;
  jurisdiction: string;
  purpose?: string;
}

export function generateNda(input: NdaInput): string {
  const disclosing = cleanText(input.disclosingParty, "Disclosing party");
  const receiving = cleanText(input.receivingParty, "Receiving party");
  const date = validateIsoDate(input.effectiveDate, "Effective date");
  const jurisdiction = cleanText(input.jurisdiction, "Jurisdiction", 120);
  const purpose = input.purpose?.trim()
    ? cleanText(input.purpose, "Purpose", 400)
    : "evaluating a potential business relationship";
  if (!Number.isFinite(input.termYears) || input.termYears < 1 || input.termYears > 20) {
    throw new Error("Term must be between 1 and 20 years.");
  }
  const mutual = input.agreementType === "mutual";
  const title = mutual ? "Mutual Non-Disclosure Agreement" : "One-Way Non-Disclosure Agreement";
  const parties = mutual
    ? `This Agreement is entered into between ${disclosing} and ${receiving} (together, the "Parties").`
    : `This Agreement is entered into between ${disclosing} (the "Disclosing Party") and ${receiving} (the "Receiving Party").`;
  const obligations = mutual
    ? "Each Party may receive Confidential Information from the other and must protect it using the same standard of care it uses for its own confidential information, and in no event less than reasonable care."
    : "The Receiving Party must use the Confidential Information only for the Purpose, protect it with at least reasonable care, and limit access to personnel or advisers who need to know it.";
  const disclosureException = mutual
    ? "A Party may disclose Confidential Information if required by law or court order, provided it gives prompt notice to the other Party where legally permitted."
    : "The Receiving Party may disclose Confidential Information if required by law or court order, provided it gives prompt notice to the Disclosing Party where legally permitted.";
  const term = Math.round(input.termYears * 10) / 10;
  return `# ${title}

**Effective date:** ${dateLabel(date)}

**Parties:** ${disclosing} and ${receiving}

## 1. Purpose
${parties} The Parties wish to exchange information for the purpose of ${purpose}.

## 2. Confidential Information
"Confidential Information" means non-public business, technical, financial, customer, product or commercial information disclosed by one Party to the other, whether orally, in writing or in any other form, that is marked confidential or would reasonably be understood to be confidential.

## 3. Obligations
${obligations}
The receiving Party shall not disclose Confidential Information to any third party except its employees, officers, professional advisers or contractors who need to know it for the Purpose and who are bound by confidentiality obligations at least as protective as this Agreement.

## 4. Exclusions
Confidential Information does not include information that: (a) is or becomes publicly available without breach of this Agreement; (b) was lawfully known to the recipient before disclosure; (c) is lawfully received from a third party without confidentiality obligations; or (d) is independently developed without use of the disclosed information.
${disclosureException}

## 5. Term and Termination
This Agreement begins on ${dateLabel(date)} and continues for ${term} year${term === 1 ? "" : "s"}. Confidentiality obligations continue after expiry for as long as the information remains confidential, or for three years after disclosure, whichever is longer.

## 6. Return or Destruction
Upon written request or termination, the recipient shall return or destroy the disclosing Party's Confidential Information, except copies retained by law or automatic backup systems.

## 7. Remedies
The Parties acknowledge that a breach of this Agreement may cause irreparable harm for which monetary damages may be inadequate. The affected Party may seek injunctive relief in addition to other remedies available at law.

## 8. Governing Law and Jurisdiction
This Agreement is governed by the laws applicable in ${jurisdiction}, and the courts there shall have jurisdiction over disputes arising out of it.

## 9. Entire Agreement
This Agreement is the complete understanding between the Parties regarding the purpose described above and may be amended only in writing signed by both Parties.

**Signed:**

${disclosing}
Signature: __________________________  Date: ____________

${receiving}
Signature: __________________________  Date: ____________

---
*Template only, not legal advice. Have a qualified lawyer review before signing.*
`;
}

export interface PrivacyPolicyInput {
  siteName: string;
  companyName: string;
  contactEmail: string;
  websiteUrl: string;
  effectiveDate: string;
  usesCookies?: boolean;
  usesAnalytics?: boolean;
  hasContactForms?: boolean;
  usesPayments?: boolean;
}

export function generatePrivacyPolicy(input: PrivacyPolicyInput): string {
  const siteName = cleanText(input.siteName, "Website or app name", 120);
  const companyName = cleanText(input.companyName, "Company name", 160);
  const contactEmail = validateEmail(input.contactEmail);
  const websiteUrl = cleanText(input.websiteUrl, "Website URL", 200);
  const effectiveDate = validateIsoDate(input.effectiveDate, "Effective date");
  const usesCookies = Boolean(input.usesCookies);
  const usesAnalytics = Boolean(input.usesAnalytics);
  const hasContactForms = Boolean(input.hasContactForms);
  const usesPayments = Boolean(input.usesPayments);

  const collected = [
    hasContactForms ? "- Contact details you submit through forms, such as name, email address and message." : null,
    usesPayments ? "- Payment and billing details needed to process transactions through a payment provider." : null,
    "- Technical and usage information sent by your browser, such as device type, browser version and page views.",
  ].filter(Boolean).join("\n");

  return `# Privacy Policy for ${siteName}

**Effective date:** ${dateLabel(effectiveDate)}

${companyName} ("we", "us" or "our") operates ${websiteUrl} ("${siteName}"). This policy explains what information we collect, how we use it and the choices available to you.

## 1. Information We Collect
${collected}

## 2. How We Use Information
We use information to operate and improve ${siteName}, respond to enquiries, maintain security, prevent abuse and meet legal obligations. We do not sell personal information.

## 3. Cookies${usesCookies ? "" : " and Similar Technologies"}
${usesCookies ? "We use cookies and similar technologies to remember preferences and keep the service working properly." : "We use only strictly necessary storage needed to keep the service working."}${usesAnalytics ? " We may use analytics tools to understand aggregate traffic patterns." : ""}
You can control cookies through your browser settings.

## 4. Sharing
We share information only with service providers that help operate ${siteName}, when required by law, or in connection with a business transfer. Those providers are required to protect the information they handle.

## 5. Data Retention and Security
We retain information only for as long as needed for the purposes described above. We use reasonable technical and organisational safeguards, but no method of transmission or storage is completely secure.

## 6. Your Rights
Depending on your location, you may request access, correction, deletion or a copy of your personal information, or object to certain processing. Contact us at ${contactEmail} to exercise these rights.

## 7. Children
${siteName} is not directed to children under the age required by applicable law, and we do not knowingly collect their personal information.

## 8. Changes
We may update this policy from time to time. The revised policy will be posted on this page with a new effective date.

## 9. Contact
Questions about this policy can be sent to ${contactEmail}.

---
*Template only, not legal advice. Review with a qualified lawyer before publishing.*
`;
}

export interface TermsInput {
  siteName: string;
  companyName: string;
  contactEmail: string;
  websiteUrl: string;
  effectiveDate: string;
  jurisdiction: string;
  sellsProducts?: boolean;
  allowsUserContent?: boolean;
}

export function generateTermsAndConditions(input: TermsInput): string {
  const siteName = cleanText(input.siteName, "Website or app name", 120);
  const companyName = cleanText(input.companyName, "Company name", 160);
  const contactEmail = validateEmail(input.contactEmail);
  const websiteUrl = cleanText(input.websiteUrl, "Website URL", 200);
  const effectiveDate = validateIsoDate(input.effectiveDate, "Effective date");
  const jurisdiction = cleanText(input.jurisdiction, "Jurisdiction", 120);
  const sellsProducts = Boolean(input.sellsProducts);
  const allowsUserContent = Boolean(input.allowsUserContent);

  return `# Terms and Conditions for ${siteName}

**Effective date:** ${dateLabel(effectiveDate)}

These Terms govern your use of ${websiteUrl} ("${siteName}"), operated by ${companyName}. By accessing or using ${siteName}, you agree to these Terms. If you do not agree, do not use the service.

## 1. Use of the Service
You may use ${siteName} only for lawful purposes and in accordance with these Terms. You must not interfere with the service, attempt to bypass security controls, scrape the service in a way that degrades performance, or violate any applicable law.

## 2. Accounts and Eligibility
If an account is required, you are responsible for keeping your login details accurate and confidential. You must be old enough to enter a binding contract under the laws that apply to you.

## 3. Content and Intellectual Property
${siteName}, including its design, text, graphics, logos and software, belongs to ${companyName} or its licensors and is protected by intellectual property laws. You may not copy, modify, distribute or create derivative works without prior written permission.

## 4. Acceptable Conduct${allowsUserContent ? " and User Content" : ""}
${allowsUserContent ? `You retain ownership of content you submit, but grant ${companyName} a worldwide, non-exclusive licence to host, display and process that content to operate the service. You must not post unlawful, defamatory, infringing, harmful or misleading content.` : "You must not misuse the service, submit unlawful material or use automated tools that impose an unreasonable load on the service."}

## 5. Fees and Payments
${sellsProducts ? "Paid features and products are billed as described on the relevant page. You authorise us or our payment processor to charge the stated amount. Prices may change with notice, and refunds are handled as required by applicable law or the stated policy." : "The service is provided free of charge unless a paid feature is clearly indicated on the relevant page. If paid features are introduced, the applicable fees will be shown before purchase."}

## 6. Disclaimer and Limitation of Liability
The service is provided on an "as is" and "as available" basis. To the fullest extent permitted by law, ${companyName} disclaims implied warranties and is not liable for indirect, incidental, special or consequential damages, or for loss of data, profits or business opportunities arising from your use of ${siteName}.

## 7. Indemnity
You agree to indemnify and hold harmless ${companyName} from claims, losses and reasonable legal costs arising from your breach of these Terms or misuse of the service.

## 8. Termination
We may suspend or terminate access to ${siteName} if you breach these Terms or if we decide to discontinue the service.

## 9. Governing Law
These Terms are governed by the laws applicable in ${jurisdiction}. Disputes are subject to the exclusive jurisdiction of the courts located there.

## 10. Contact
Questions about these Terms can be sent to ${contactEmail}.

---
*Template only, not legal advice. Review with a qualified lawyer before publishing.*
`;
}

export interface RentAgreementInput {
  landlordName: string;
  tenantName: string;
  propertyAddress: string;
  city: string;
  monthlyRent: number;
  deposit: number;
  startDate: string;
  durationMonths: number;
  noticeDays: number;
}

export function generateRentAgreement(input: RentAgreementInput): string {
  const landlord = cleanText(input.landlordName, "Landlord name");
  const tenant = cleanText(input.tenantName, "Tenant name");
  const address = cleanText(input.propertyAddress, "Property address", 400);
  const city = cleanText(input.city, "City", 100);
  const startDate = validateIsoDate(input.startDate, "Start date");
  validateAmount(input.monthlyRent, "Monthly rent");
  validateAmount(input.deposit, "Security deposit");
  if (!Number.isFinite(input.durationMonths) || input.durationMonths < 1 || input.durationMonths > 120) {
    throw new Error("Duration must be between 1 and 120 months.");
  }
  if (!Number.isFinite(input.noticeDays) || input.noticeDays < 0 || input.noticeDays > 180) {
    throw new Error("Notice period must be between 0 and 180 days.");
  }
  const start = new Date(`${startDate}T00:00:00.000Z`);
  const end = new Date(start.getTime());
  end.setUTCMonth(end.getUTCMonth() + Math.round(input.durationMonths));
  end.setUTCDate(end.getUTCDate() - 1);
  const endIso = end.toISOString().slice(0, 10);
  const rent = Math.round(input.monthlyRent);
  const deposit = Math.round(input.deposit);
  const duration = Math.round(input.durationMonths);
  return `# Leave and Licence / Rent Agreement

This agreement is made on ${dateLabel(startDate)} between **${landlord}** ("Landlord") and **${tenant}** ("Tenant").

## 1. Premises
The Landlord permits the Tenant to use the residential property at ${address}, ${city} (the "Premises"), for residential purposes only.

## 2. Term
The tenancy begins on ${dateLabel(startDate)} and ends on ${dateLabel(endIso)}, a period of ${duration} month${duration === 1 ? "" : "s"}. It may be renewed only by written agreement.

## 3. Rent
The Tenant shall pay a monthly rent of ₹${rent.toLocaleString("en-IN")} on or before the 5th day of each English calendar month. Rent may be paid by bank transfer to the account nominated by the Landlord.

## 4. Security Deposit
The Tenant has paid an interest-free refundable security deposit of ₹${deposit.toLocaleString("en-IN")}. The Landlord shall refund it within 30 days of the Tenant vacating and handing over vacant possession, after deducting unpaid rent, utility dues and damage beyond normal wear and tear.

## 5. Utilities and Maintenance
The Tenant shall pay electricity, water, internet and other utilities consumed at the Premises. Routine minor repairs shall be borne by the Tenant; structural repairs and major repairs to fixtures shall be borne by the Landlord.

## 6. Notice and Termination
Either Party may terminate this agreement by giving ${Math.round(input.noticeDays)} days' written notice. A shorter notice may be accepted by mutual written consent.

## 7. Use and Alterations
The Tenant shall not sublet the Premises or make structural alterations without the Landlord's prior written consent. The Tenant shall keep the Premises clean and use it only for lawful residential purposes.

## 8. Inspection
The Landlord or an authorised representative may inspect the Premises at a reasonable time after giving prior notice to the Tenant.

## 9. Governing Law
This agreement is governed by the laws applicable in ${city} and disputes shall be subject to the jurisdiction of courts there.

**Landlord:** ${landlord}
Signature: __________________________  Date: ____________

**Tenant:** ${tenant}
Signature: __________________________  Date: ____________

Witness 1: __________________________

Witness 2: __________________________

---
*Template only, not legal advice. Adapt to local stamp duty and registration requirements.*
`;
}

export interface FreelanceContractInput {
  freelancerName: string;
  clientName: string;
  projectScope: string;
  deliverables: string;
  totalFee: number;
  advancePercent: number;
  startDate: string;
  deliveryDate: string;
  jurisdiction: string;
  revisionRounds?: number;
}

export function generateFreelanceContract(input: FreelanceContractInput): string {
  const freelancer = cleanText(input.freelancerName, "Freelancer name");
  const client = cleanText(input.clientName, "Client name");
  const scope = cleanText(input.projectScope, "Project scope", 800);
  const deliverables = cleanText(input.deliverables, "Deliverables", 800);
  const jurisdiction = cleanText(input.jurisdiction, "Jurisdiction", 120);
  const startDate = validateIsoDate(input.startDate, "Start date");
  const deliveryDate = validateIsoDate(input.deliveryDate, "Delivery date");
  if (deliveryDate < startDate) {
    throw new Error("Delivery date cannot be before the start date.");
  }
  validateAmount(input.totalFee, "Total fee");
  if (!Number.isFinite(input.advancePercent) || input.advancePercent < 0 || input.advancePercent > 100) {
    throw new Error("Advance percentage must be between 0 and 100.");
  }
  const revisions = input.revisionRounds ?? 2;
  if (!Number.isInteger(revisions) || revisions < 0 || revisions > 20) {
    throw new Error("Revision rounds must be a whole number between 0 and 20.");
  }
  const fee = Math.round(input.totalFee);
  const advance = Math.round(fee * (input.advancePercent / 100));
  const balance = fee - advance;
  return `# Freelance Services Agreement

This Agreement is made between **${client}** ("Client") and **${freelancer}** ("Freelancer") and is effective from ${dateLabel(startDate)}.

## 1. Services and Deliverables
The Freelancer will provide: ${scope}.
Deliverables: ${deliverables}.

## 2. Timeline
Work begins on ${dateLabel(startDate)} and the final deliverables are due by ${dateLabel(deliveryDate)}. Delays caused by the Client or by events outside the Freelancer's reasonable control extend the deadline by a corresponding period.

## 3. Fees and Payment
The total fee is ₹${fee.toLocaleString("en-IN")}. An advance of ${input.advancePercent}% (₹${advance.toLocaleString("en-IN")}) is payable before work begins. The remaining ₹${balance.toLocaleString("en-IN")} is payable within 7 days of delivery. Late payments may attract interest of 1.5% per month on the overdue amount.

## 4. Revisions
The fee includes ${revisions} round${revisions === 1 ? "" : "s"} of reasonable revisions within the agreed scope. Additional revisions or new requirements will be quoted separately in writing.

## 5. Intellectual Property
Upon receipt of full payment, the Freelancer assigns to the Client all rights in the final deliverables. The Freelancer may retain ownership of pre-existing tools, templates and portfolio rights, and may display the work in a portfolio unless the Client requests confidentiality in writing.

## 6. Confidentiality
Each Party shall keep the other Party's non-public business and technical information confidential and use it only for this engagement.

## 7. Termination
Either Party may terminate this Agreement with 7 days' written notice. The Client shall pay for all work completed and approved up to the termination date.

## 8. Independent Contractor
The Freelancer is an independent contractor. Nothing in this Agreement creates an employment, partnership or agency relationship.

## 9. Limitation of Liability
The Freelancer's total liability under this Agreement is limited to the fees paid for the services. Neither Party is liable for indirect or consequential losses.

## 10. Governing Law
This Agreement is governed by the laws applicable in ${jurisdiction}.

**Client:** ${client}
Signature: __________________________  Date: ____________

**Freelancer:** ${freelancer}
Signature: __________________________  Date: ____________

---
*Template only, not legal advice. Review with a qualified lawyer before signing.*
`;
}

export interface LegalNoticeInput {
  senderName: string;
  senderAddress: string;
  recipientName: string;
  recipientAddress: string;
  subject: string;
  facts: string;
  demand: string;
  responseDays: number;
  noticeDate: string;
  advocateName?: string;
}

export function generateLegalNotice(input: LegalNoticeInput): string {
  const senderName = cleanText(input.senderName, "Sender name");
  const senderAddress = cleanText(input.senderAddress, "Sender address", 400);
  const recipientName = cleanText(input.recipientName, "Recipient name");
  const recipientAddress = cleanText(input.recipientAddress, "Recipient address", 400);
  const subject = cleanText(input.subject, "Subject", 250);
  const facts = cleanText(input.facts, "Facts", 1600);
  const demand = cleanText(input.demand, "Demand", 800);
  const noticeDate = validateIsoDate(input.noticeDate, "Notice date");
  if (!Number.isFinite(input.responseDays) || input.responseDays < 1 || input.responseDays > 60) {
    throw new Error("Response period must be between 1 and 60 days.");
  }
  const advocate = input.advocateName?.trim()
    ? cleanText(input.advocateName, "Advocate name", 160)
    : "";
  return `# Legal Notice

**Date:** ${dateLabel(noticeDate)}

**To:**
${recipientName}
${recipientAddress}

**From:**
${senderName}
${senderAddress}
${advocate ? `Through: ${advocate}\n` : ""}
**Subject: ${subject}**

Dear ${recipientName},

Under the instructions of my client, ${senderName}, I hereby serve upon you the following legal notice:

1. The facts giving rise to this notice are as follows: ${facts}

2. In view of the above, you are called upon to ${demand}.

3. You are required to comply with the aforesaid demand within ${Math.round(input.responseDays)} days from the date of receipt of this notice.

4. Please note that if you fail to respond or comply within the stated period, my client shall be constrained to take appropriate legal proceedings against you at your risk as to costs and consequences, without further notice.

A copy of this notice is retained in our office for record and future reference.

Yours faithfully,

${advocate || senderName}
${senderAddress}

---
*Template only, not legal advice. Send by a method that creates proof of delivery and consult a lawyer before taking legal action.*
`;
}
