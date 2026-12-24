"use client";

import { useMemo, useState } from "react";
import { ResultActions } from "@/components/tools/developer/ResultActions";
import {
  ErrorAlert,
  inputClass,
  labelClass,
  numberValue,
  selectClass,
  textareaClass,
} from "@/components/tools/Phase5Ui";
import {
  generateAffidavit,
  generateCeaseAndDesist,
  generateLastWill,
  generateLlcOperatingAgreement,
  generatePartnershipAgreement,
  generatePowerOfAttorney,
  type CeaseDesistIssue,
  type LlcManagement,
  type PowerOfAttorneyType,
} from "@/lib/engines/legalPhase2";

function Field({
  id,
  label,
  type = "text",
  value,
  onChange,
  placeholder,
  min,
  max,
  step,
}: {
  id: string;
  label: string;
  type?: "text" | "number" | "date";
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  min?: string;
  max?: string;
  step?: string;
}) {
  return (
    <div className="space-y-1.5">
      <label htmlFor={id} className={labelClass}>
        {label}
      </label>
      <input
        id={id}
        type={type}
        inputMode={type === "number" ? "decimal" : undefined}
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        className={inputClass}
      />
    </div>
  );
}

function TextAreaField({
  id,
  label,
  value,
  onChange,
  placeholder,
  rows = 3,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  rows?: number;
}) {
  return (
    <div className="space-y-1.5">
      <label htmlFor={id} className={labelClass}>
        {label}
      </label>
      <textarea
        id={id}
        rows={rows}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        className={textareaClass}
      />
    </div>
  );
}

function Disclaimer({ children }: { children: React.ReactNode }) {
  return <p className="text-xs leading-relaxed text-[var(--text-secondary)]">{children}</p>;
}

function GeneratedOutput({
  title,
  value,
  fileName,
  emptyHint,
}: {
  title: string;
  value: string;
  fileName: string;
  emptyHint: string;
}) {
  return (
    <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-medium text-[var(--text-secondary)]">{title}</span>
        <ResultActions value={value} fileName={fileName} />
      </div>
      {value ? (
        <pre className="mt-3 max-h-[36rem] overflow-auto whitespace-pre-wrap break-words font-mono text-base leading-relaxed text-[var(--text-primary)]">
          {value}
        </pre>
      ) : (
        <p className="mt-3 text-sm text-[var(--text-muted)]">{emptyHint}</p>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Power of Attorney Generator                                         */
/* ------------------------------------------------------------------ */

export function PowerOfAttorneyGenerator() {
  const [principalName, setPrincipalName] = useState("");
  const [agentName, setAgentName] = useState("");
  const [jurisdiction, setJurisdiction] = useState("");
  const [effectiveDate, setEffectiveDate] = useState("");
  const [powerType, setPowerType] = useState<PowerOfAttorneyType>("general");
  const [specificPowers, setSpecificPowers] = useState("");
  const [expiryDate, setExpiryDate] = useState("");

  const outcome = useMemo(() => {
    if (!principalName.trim() || !agentName.trim() || !jurisdiction.trim() || !effectiveDate) {
      return { text: "", error: null };
    }
    try {
      return {
        text: generatePowerOfAttorney({
          principalName,
          agentName,
          jurisdiction,
          effectiveDate,
          powerType,
          specificPowers,
          expiryDate,
        }),
        error: null,
      };
    } catch (error) {
      return {
        text: "",
        error: error instanceof Error ? error.message : "Could not generate the power of attorney.",
      };
    }
  }, [agentName, effectiveDate, expiryDate, jurisdiction, powerType, principalName, specificPowers]);

  return (
    <div className="space-y-5">
      <Disclaimer>
        Draft a general, special or medical power of attorney naming an agent to act for you. Rules on signing, witnesses, notarisation and registration differ by jurisdiction, so have the draft reviewed locally.
      </Disclaimer>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field id="poa-principal" label="Principal name" value={principalName} onChange={setPrincipalName} placeholder="Anita Rao" />
        <Field id="poa-agent" label="Agent (attorney-in-fact) name" value={agentName} onChange={setAgentName} placeholder="Vikram Rao" />
        <div className="space-y-1.5">
          <label htmlFor="poa-type" className={labelClass}>Type of power of attorney</label>
          <select id="poa-type" value={powerType} onChange={(e) => setPowerType(e.target.value as PowerOfAttorneyType)} className={selectClass}>
            <option value="general">General — broad financial and business powers</option>
            <option value="special">Special — limited to specific powers</option>
            <option value="medical">Medical — healthcare decisions</option>
          </select>
        </div>
        <Field id="poa-jurisdiction" label="Governing law / jurisdiction" value={jurisdiction} onChange={setJurisdiction} placeholder="Karnataka, India" />
        <Field id="poa-date" label="Effective date" type="date" value={effectiveDate} onChange={setEffectiveDate} />
        <Field id="poa-expiry" label="Expiry date (optional)" type="date" value={expiryDate} onChange={setExpiryDate} />
      </div>
      <TextAreaField
        id="poa-powers"
        label={powerType === "special" ? "Specific powers (required for a special power of attorney)" : "Specific powers or limits (optional note)"}
        value={specificPowers}
        onChange={setSpecificPowers}
        placeholder="For example: to sell my flat at 12 Lake View, Pune, and sign the sale deed and related registration papers."
        rows={3}
      />
      {outcome.error && <ErrorAlert message={outcome.error} />}
      <GeneratedOutput
        title="Power of attorney draft"
        value={outcome.text}
        fileName="power-of-attorney.txt"
        emptyHint="Enter the principal, agent, jurisdiction and effective date to generate a draft. Choose Special if you want to limit the powers."
      />
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Last Will and Testament Generator                                   */
/* ------------------------------------------------------------------ */

export function LastWillAndTestamentGenerator() {
  const [testatorName, setTestatorName] = useState("");
  const [testatorAddress, setTestatorAddress] = useState("");
  const [executorName, setExecutorName] = useState("");
  const [beneficiaryName, setBeneficiaryName] = useState("");
  const [relationship, setRelationship] = useState("");
  const [bequest, setBequest] = useState("");
  const [jurisdiction, setJurisdiction] = useState("");
  const [date, setDate] = useState("");

  const outcome = useMemo(() => {
    if (
      !testatorName.trim() ||
      !executorName.trim() ||
      !beneficiaryName.trim() ||
      !relationship.trim() ||
      !jurisdiction.trim() ||
      !date
    ) {
      return { text: "", error: null };
    }
    try {
      return {
        text: generateLastWill({
          testatorName,
          testatorAddress,
          executorName,
          beneficiaryName,
          relationship,
          bequest,
          jurisdiction,
          date,
        }),
        error: null,
      };
    } catch (error) {
      return {
        text: "",
        error: error instanceof Error ? error.message : "Could not generate the will draft.",
      };
    }
  }, [beneficiaryName, bequest, date, executorName, jurisdiction, relationship, testatorAddress, testatorName]);

  return (
    <div className="space-y-5">
      <Disclaimer>
        Create a simple last will and testament draft naming an executor and beneficiary. Will formalities, witness requirements and forced-heir rules vary widely; review the draft with a qualified lawyer before signing.
      </Disclaimer>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field id="will-testator" label="Your full name (testator)" value={testatorName} onChange={setTestatorName} placeholder="Meera Shah" />
        <Field id="will-address" label="Your address (optional)" value={testatorAddress} onChange={setTestatorAddress} placeholder="12 Lake View, Pune" />
        <Field id="will-executor" label="Executor name" value={executorName} onChange={setExecutorName} placeholder="Rohan Shah" />
        <Field id="will-beneficiary" label="Beneficiary name" value={beneficiaryName} onChange={setBeneficiaryName} placeholder="Kavita Shah" />
        <Field id="will-relationship" label="Beneficiary relationship" value={relationship} onChange={setRelationship} placeholder="spouse" />
        <Field id="will-jurisdiction" label="State / country (jurisdiction)" value={jurisdiction} onChange={setJurisdiction} placeholder="Maharashtra, India" />
        <Field id="will-date" label="Date of signing" type="date" value={date} onChange={setDate} />
      </div>
      <TextAreaField
        id="will-bequest"
        label="Specific bequest"
        value={bequest}
        onChange={setBequest}
        placeholder="For example: my apartment at 12 Lake View, Pune, or 50% of my bank savings."
        rows={3}
      />
      {outcome.error && <ErrorAlert message={outcome.error} />}
      <GeneratedOutput
        title="Last will and testament draft"
        value={outcome.text}
        fileName="last-will-and-testament.txt"
        emptyHint="Fill in the testator, executor, beneficiary, bequest, jurisdiction and date to generate a draft will. The document still needs valid witnesses and local formalities."
      />
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Affidavit Generator                                                 */
/* ------------------------------------------------------------------ */

export function AffidavitGenerator() {
  const [deponentName, setDeponentName] = useState("");
  const [relationName, setRelationName] = useState("");
  const [address, setAddress] = useState("");
  const [purpose, setPurpose] = useState("");
  const [facts, setFacts] = useState("");
  const [place, setPlace] = useState("");
  const [date, setDate] = useState("");

  const outcome = useMemo(() => {
    if (
      !deponentName.trim() ||
      !relationName.trim() ||
      !address.trim() ||
      !purpose.trim() ||
      !facts.trim() ||
      !place.trim() ||
      !date
    ) {
      return { text: "", error: null };
    }
    try {
      return {
        text: generateAffidavit({
          deponentName,
          relationName,
          address,
          purpose,
          facts,
          place,
          date,
        }),
        error: null,
      };
    } catch (error) {
      return {
        text: "",
        error: error instanceof Error ? error.message : "Could not generate the affidavit.",
      };
    }
  }, [address, date, deponentName, facts, place, purpose, relationName]);

  return (
    <div className="space-y-5">
      <Disclaimer>
        Generate an affidavit draft for a declaration such as a name correction, address proof or lost-document statement. Affidavits generally need to be sworn before a notary or oath commissioner, and some authorities prescribe a specific format.
      </Disclaimer>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field id="affidavit-name" label="Deponent full name" value={deponentName} onChange={setDeponentName} placeholder="Neha Verma" />
        <Field id="affidavit-relation" label="Father's / husband's / spouse's name" value={relationName} onChange={setRelationName} placeholder="Suresh Verma" />
        <Field id="affidavit-purpose" label="Purpose of the affidavit" value={purpose} onChange={setPurpose} placeholder="name correction in records" />
        <Field id="affidavit-place" label="Place of affirmation" value={place} onChange={setPlace} placeholder="Pune" />
        <Field id="affidavit-date" label="Date" type="date" value={date} onChange={setDate} />
        <div className="sm:col-span-2">
          <Field id="affidavit-address" label="Residential address" value={address} onChange={setAddress} placeholder="12 Park Street, Pune" />
        </div>
      </div>
      <TextAreaField
        id="affidavit-facts"
        label="Facts you are affirming"
        value={facts}
        onChange={setFacts}
        placeholder="My name was recorded as Neha S. Verma in my school register. My legal name is Neha Verma."
        rows={5}
      />
      <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
        Leave a blank line between separate facts to number them as separate paragraphs.
      </p>
      {outcome.error && <ErrorAlert message={outcome.error} />}
      <GeneratedOutput
        title="Affidavit draft"
        value={outcome.text}
        fileName="affidavit.txt"
        emptyHint="Fill in the deponent, relation, address, purpose, facts, place and date to generate an affidavit draft."
      />
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Partnership Agreement Generator                                     */
/* ------------------------------------------------------------------ */

export function PartnershipAgreementGenerator() {
  const [firmName, setFirmName] = useState("");
  const [partnerA, setPartnerA] = useState("");
  const [partnerB, setPartnerB] = useState("");
  const [businessNature, setBusinessNature] = useState("");
  const [jurisdiction, setJurisdiction] = useState("");
  const [startDate, setStartDate] = useState("");
  const [capitalA, setCapitalA] = useState("");
  const [capitalB, setCapitalB] = useState("");
  const [shareA, setShareA] = useState("50");

  const outcome = useMemo(() => {
    if (
      !firmName.trim() ||
      !partnerA.trim() ||
      !partnerB.trim() ||
      !businessNature.trim() ||
      !jurisdiction.trim() ||
      !startDate ||
      !capitalA.trim() ||
      !capitalB.trim() ||
      !shareA.trim()
    ) {
      return { text: "", error: null };
    }
    try {
      return {
        text: generatePartnershipAgreement({
          firmName,
          partnerAName: partnerA,
          partnerBName: partnerB,
          businessNature,
          jurisdiction,
          startDate,
          capitalA: numberValue(capitalA),
          capitalB: numberValue(capitalB),
          profitShareAPercent: numberValue(shareA),
        }),
        error: null,
      };
    } catch (error) {
      return {
        text: "",
        error: error instanceof Error ? error.message : "Could not generate the partnership agreement.",
      };
    }
  }, [businessNature, capitalA, capitalB, firmName, jurisdiction, partnerA, partnerB, shareA, startDate]);

  return (
    <div className="space-y-5">
      <Disclaimer>
        Draft a two-partner partnership agreement covering capital, profit sharing, management and exit. Registration and stamp duty rules differ by jurisdiction, so review the draft with a local professional before signing.
      </Disclaimer>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field id="partnership-firm" label="Firm or business name" value={firmName} onChange={setFirmName} placeholder="Lakeview Traders" />
        <Field id="partnership-business" label="Nature of business" value={businessNature} onChange={setBusinessNature} placeholder="wholesale grocery distribution" />
        <Field id="partnership-a" label="First partner name" value={partnerA} onChange={setPartnerA} placeholder="Asha Rao" />
        <Field id="partnership-b" label="Second partner name" value={partnerB} onChange={setPartnerB} placeholder="Mohan Das" />
        <Field id="partnership-city" label="State / country (jurisdiction)" value={jurisdiction} onChange={setJurisdiction} placeholder="Karnataka, India" />
        <Field id="partnership-start" label="Partnership start date" type="date" value={startDate} onChange={setStartDate} />
        <Field id="partnership-capital-a" label="First partner's capital" type="number" min="0" step="1000" value={capitalA} onChange={setCapitalA} placeholder="500000" />
        <Field id="partnership-capital-b" label="Second partner's capital" type="number" min="0" step="1000" value={capitalB} onChange={setCapitalB} placeholder="300000" />
        <Field id="partnership-share-a" label="First partner's profit share (%)" type="number" min="0.01" max="99.99" step="0.5" value={shareA} onChange={setShareA} placeholder="50" />
      </div>
      <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
        The second partner receives the remaining profit share. Use the same currency for both capital amounts.
      </p>
      {outcome.error && <ErrorAlert message={outcome.error} />}
      <GeneratedOutput
        title="Partnership agreement draft"
        value={outcome.text}
        fileName="partnership-agreement.txt"
        emptyHint="Fill in both partners, the business, jurisdiction, start date, capital contributions and profit share to generate an agreement draft."
      />
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* LLC Operating Agreement Generator                                   */
/* ------------------------------------------------------------------ */

export function LlcOperatingAgreementGenerator() {
  const [llcName, setLlcName] = useState("");
  const [jurisdiction, setJurisdiction] = useState("");
  const [member1, setMember1] = useState("");
  const [member2, setMember2] = useState("");
  const [share1, setShare1] = useState("50");
  const [managementType, setManagementType] = useState<LlcManagement>("member");
  const [effectiveDate, setEffectiveDate] = useState("");

  const outcome = useMemo(() => {
    if (
      !llcName.trim() ||
      !jurisdiction.trim() ||
      !member1.trim() ||
      !member2.trim() ||
      !share1.trim() ||
      !effectiveDate
    ) {
      return { text: "", error: null };
    }
    try {
      return {
        text: generateLlcOperatingAgreement({
          llcName,
          jurisdiction,
          member1Name: member1,
          member2Name: member2,
          member1Percent: numberValue(share1),
          managementType,
          effectiveDate,
        }),
        error: null,
      };
    } catch (error) {
      return {
        text: "",
        error: error instanceof Error ? error.message : "Could not generate the operating agreement.",
      };
    }
  }, [effectiveDate, jurisdiction, llcName, managementType, member1, member2, share1]);

  return (
    <div className="space-y-5">
      <Disclaimer>
        Draft a two-member LLC operating agreement covering ownership, voting, distributions and management. LLC rules vary by state or country, and some jurisdictions require separate formation filings; have the draft reviewed locally.
      </Disclaimer>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field id="llc-name" label="LLC name" value={llcName} onChange={setLlcName} placeholder="Northstar Studio LLC" />
        <Field id="llc-state" label="State / country of formation" value={jurisdiction} onChange={setJurisdiction} placeholder="Delaware" />
        <Field id="llc-member1" label="First member name" value={member1} onChange={setMember1} placeholder="Asha Rao" />
        <Field id="llc-member2" label="Second member name" value={member2} onChange={setMember2} placeholder="Dev Patel" />
        <Field id="llc-share1" label="First member's ownership (%)" type="number" min="0.01" max="99.99" step="0.5" value={share1} onChange={setShare1} placeholder="60" />
        <div className="space-y-1.5">
          <label htmlFor="llc-management" className={labelClass}>Management structure</label>
          <select id="llc-management" value={managementType} onChange={(e) => setManagementType(e.target.value as LlcManagement)} className={selectClass}>
            <option value="member">Member-managed</option>
            <option value="manager">Manager-managed</option>
          </select>
        </div>
        <Field id="llc-date" label="Effective date" type="date" value={effectiveDate} onChange={setEffectiveDate} />
      </div>
      <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
        The second member receives the remaining ownership percentage. This template assumes two members; add or remove members before using it for a different structure.
      </p>
      {outcome.error && <ErrorAlert message={outcome.error} />}
      <GeneratedOutput
        title="LLC operating agreement draft"
        value={outcome.text}
        fileName="llc-operating-agreement.txt"
        emptyHint="Fill in the LLC name, jurisdiction, both members, ownership share, management style and effective date to generate a draft."
      />
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Cease and Desist Letter Generator                                   */
/* ------------------------------------------------------------------ */

export function CeaseAndDesistLetterGenerator() {
  const [senderName, setSenderName] = useState("");
  const [senderAddress, setSenderAddress] = useState("");
  const [recipientName, setRecipientName] = useState("");
  const [recipientAddress, setRecipientAddress] = useState("");
  const [issueType, setIssueType] = useState<CeaseDesistIssue>("copyright");
  const [conduct, setConduct] = useState("");
  const [demand, setDemand] = useState("");
  const [responseDays, setResponseDays] = useState("7");
  const [date, setDate] = useState("");
  const [jurisdiction, setJurisdiction] = useState("");

  const outcome = useMemo(() => {
    if (
      !senderName.trim() ||
      !senderAddress.trim() ||
      !recipientName.trim() ||
      !recipientAddress.trim() ||
      !conduct.trim() ||
      !demand.trim() ||
      !responseDays.trim() ||
      !date
    ) {
      return { text: "", error: null };
    }
    try {
      return {
        text: generateCeaseAndDesist({
          senderName,
          senderAddress,
          recipientName,
          recipientAddress,
          issueType,
          conduct,
          demand,
          responseDays: numberValue(responseDays),
          date,
          jurisdiction,
        }),
        error: null,
      };
    } catch (error) {
      return {
        text: "",
        error: error instanceof Error ? error.message : "Could not generate the letter.",
      };
    }
  }, [conduct, date, demand, issueType, jurisdiction, recipientAddress, recipientName, responseDays, senderAddress, senderName]);

  return (
    <div className="space-y-5">
      <Disclaimer>
        Draft a formal cease and desist letter describing the conduct, your demand and a response deadline. This is a template, not legal advice; for serious disputes or possible litigation, have a lawyer review and send it.
      </Disclaimer>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field id="cease-sender" label="Your name (sender)" value={senderName} onChange={setSenderName} placeholder="Neha Verma" />
        <Field id="cease-recipient" label="Recipient name" value={recipientName} onChange={setRecipientName} placeholder="Orbit Traders" />
        <div className="sm:col-span-2">
          <Field id="cease-sender-address" label="Your address" value={senderAddress} onChange={setSenderAddress} placeholder="12 Park Street, Pune" />
        </div>
        <div className="sm:col-span-2">
          <Field id="cease-recipient-address" label="Recipient address" value={recipientAddress} onChange={setRecipientAddress} placeholder="45 Market Road, Pune" />
        </div>
        <div className="space-y-1.5">
          <label htmlFor="cease-type" className={labelClass}>Issue type</label>
          <select id="cease-type" value={issueType} onChange={(e) => setIssueType(e.target.value as CeaseDesistIssue)} className={selectClass}>
            <option value="copyright">Copyright infringement</option>
            <option value="trademark">Trademark infringement</option>
            <option value="harassment">Harassment</option>
            <option value="defamation">Defamation</option>
            <option value="breach">Breach of obligation</option>
          </select>
        </div>
        <Field id="cease-days" label="Days to respond" type="number" min="1" max="60" step="1" value={responseDays} onChange={setResponseDays} placeholder="7" />
        <Field id="cease-date" label="Letter date" type="date" value={date} onChange={setDate} />
        <Field id="cease-jurisdiction" label="Governing law / jurisdiction (optional)" value={jurisdiction} onChange={setJurisdiction} placeholder="India" />
      </div>
      <TextAreaField
        id="cease-conduct"
        label="What is the other party doing?"
        value={conduct}
        onChange={setConduct}
        placeholder="For example: using my photograph on your product listings without permission."
        rows={3}
      />
      <TextAreaField
        id="cease-demand"
        label="What must the recipient do?"
        value={demand}
        onChange={setDemand}
        placeholder="For example: remove the photograph from all listings and confirm deletion."
        rows={3}
      />
      <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
        The letter automatically begins by demanding that the conduct stop and asks for written confirmation within your response period. Add any other specific steps in the demand field.
      </p>
      {outcome.error && <ErrorAlert message={outcome.error} />}
      <GeneratedOutput
        title="Cease and desist letter draft"
        value={outcome.text}
        fileName="cease-and-desist-letter.txt"
        emptyHint="Fill in both parties, the conduct, your demand, the response period and date to generate a letter draft."
      />
    </div>
  );
}
