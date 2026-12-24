"use client";

import { useMemo, useState } from "react";
import { ResultActions } from "@/components/tools/developer/ResultActions";
import {
  generateFreelanceContract,
  generateLegalNotice,
  generateNda,
  generatePrivacyPolicy,
  generateRentAgreement,
  generateTermsAndConditions,
} from "@/lib/engines/legal";

const labelClass = "block text-xs font-medium text-[var(--text-secondary)]";
const inputClass =
  "w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-base text-[var(--text-primary)] focus:border-[var(--accent-primary)]";
const textareaClass =
  "w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 font-mono text-base leading-relaxed text-[var(--text-primary)] focus:border-[var(--accent-primary)]";
const resultCardClass =
  "rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4";

function ErrorAlert({ message }: { message: string }) {
  return (
    <div
      role="alert"
      className="rounded-xl border border-[var(--danger)] bg-[var(--danger-soft)] px-3.5 py-2.5 text-sm text-[var(--danger)]"
    >
      {message}
    </div>
  );
}

function numberValue(value: string): number {
  return value.trim() === "" ? Number.NaN : Number(value);
}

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
  type?: "text" | "number" | "date" | "email" | "url";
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
    <div className={resultCardClass}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-medium text-[var(--text-secondary)]">{title}</span>
        <ResultActions value={value} fileName={fileName} />
      </div>
      {value ? (
        <pre className="mt-3 max-h-[32rem] overflow-auto whitespace-pre-wrap break-words font-mono text-sm leading-relaxed text-[var(--text-primary)]">
          {value}
        </pre>
      ) : (
        <p className="mt-3 text-sm text-[var(--text-muted)]">{emptyHint}</p>
      )}
    </div>
  );
}

function Disclaimer({ children }: { children: React.ReactNode }) {
  return (
    <p className="text-xs leading-relaxed text-[var(--text-secondary)]">{children}</p>
  );
}

/* ------------------------------------------------------------------ */
/* NDA Generator                                                       */
/* ------------------------------------------------------------------ */

export function NdaGenerator() {
  const [agreementType, setAgreementType] = useState<"mutual" | "one-way">("mutual");
  const [disclosingParty, setDisclosingParty] = useState("");
  const [receivingParty, setReceivingParty] = useState("");
  const [effectiveDate, setEffectiveDate] = useState("");
  const [termYears, setTermYears] = useState("3");
  const [jurisdiction, setJurisdiction] = useState("");
  const [purpose, setPurpose] = useState("");

  const outcome = useMemo(() => {
    if (
      !disclosingParty.trim() ||
      !receivingParty.trim() ||
      !effectiveDate ||
      !jurisdiction.trim() ||
      !termYears.trim()
    ) {
      return { text: "", error: null };
    }
    try {
      return {
        text: generateNda({
          agreementType,
          disclosingParty,
          receivingParty,
          effectiveDate,
          termYears: numberValue(termYears),
          jurisdiction,
          purpose,
        }),
        error: null,
      };
    } catch (error) {
      return {
        text: "",
        error: error instanceof Error ? error.message : "Could not generate the NDA.",
      };
    }
  }, [agreementType, disclosingParty, effectiveDate, jurisdiction, purpose, receivingParty, termYears]);

  return (
    <div className="space-y-5">
      <Disclaimer>
        Draft a mutual or one-way non-disclosure agreement. Fill in the parties, effective date,
        term and governing jurisdiction; everything is generated in your browser.
      </Disclaimer>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <label htmlFor="nda-type" className={labelClass}>
            Agreement type
          </label>
          <select
            id="nda-type"
            value={agreementType}
            onChange={(event) => setAgreementType(event.target.value as "mutual" | "one-way")}
            className={inputClass}
          >
            <option value="mutual">Mutual (two-way)</option>
            <option value="one-way">One-way (disclosing party only)</option>
          </select>
        </div>
        <Field
          id="nda-term"
          label="Term (years)"
          type="number"
          min="1"
          max="20"
          step="0.5"
          value={termYears}
          onChange={setTermYears}
          placeholder="3"
        />
        <Field
          id="nda-disclosing"
          label="Disclosing party"
          value={disclosingParty}
          onChange={setDisclosingParty}
          placeholder="Acme Pvt Ltd"
        />
        <Field
          id="nda-receiving"
          label="Receiving party"
          value={receivingParty}
          onChange={setReceivingParty}
          placeholder="Beta LLP"
        />
        <Field
          id="nda-date"
          label="Effective date"
          type="date"
          value={effectiveDate}
          onChange={setEffectiveDate}
        />
        <Field
          id="nda-jurisdiction"
          label="Governing jurisdiction"
          value={jurisdiction}
          onChange={setJurisdiction}
          placeholder="Delhi, India"
        />
      </div>
      <div className="space-y-1.5">
        <label htmlFor="nda-purpose" className={labelClass}>
          Purpose of disclosure (optional)
        </label>
        <textarea
          id="nda-purpose"
          rows={2}
          value={purpose}
          onChange={(event) => setPurpose(event.target.value)}
          placeholder="evaluating a potential software integration"
          className={textareaClass}
        />
      </div>
      {outcome.error && <ErrorAlert message={outcome.error} />}
      <GeneratedOutput
        title="Non-disclosure agreement"
        value={outcome.text}
        fileName="non-disclosure-agreement.md"
        emptyHint="Fill in the parties, effective date and jurisdiction to generate the NDA draft."
      />
      {outcome.text && (
        <Disclaimer>
          This is a general template, not legal advice. Have a qualified lawyer review it before
          signing.
        </Disclaimer>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Privacy Policy Generator                                            */
/* ------------------------------------------------------------------ */

export function PrivacyPolicyGenerator() {
  const [siteName, setSiteName] = useState("");
  const [companyName, setCompanyName] = useState("");
  const [contactEmail, setContactEmail] = useState("");
  const [websiteUrl, setWebsiteUrl] = useState("");
  const [effectiveDate, setEffectiveDate] = useState("");
  const [usesCookies, setUsesCookies] = useState(true);
  const [usesAnalytics, setUsesAnalytics] = useState(true);
  const [hasContactForms, setHasContactForms] = useState(true);
  const [usesPayments, setUsesPayments] = useState(false);

  const outcome = useMemo(() => {
    if (
      !siteName.trim() ||
      !companyName.trim() ||
      !contactEmail.trim() ||
      !websiteUrl.trim() ||
      !effectiveDate
    ) {
      return { text: "", error: null };
    }
    try {
      return {
        text: generatePrivacyPolicy({
          siteName,
          companyName,
          contactEmail,
          websiteUrl,
          effectiveDate,
          usesCookies,
          usesAnalytics,
          hasContactForms,
          usesPayments,
        }),
        error: null,
      };
    } catch (error) {
      return {
        text: "",
        error: error instanceof Error ? error.message : "Could not generate the privacy policy.",
      };
    }
  }, [
    companyName,
    contactEmail,
    effectiveDate,
    hasContactForms,
    siteName,
    usesAnalytics,
    usesCookies,
    usesPayments,
    websiteUrl,
  ]);

  const toggles: Array<{ id: string; label: string; checked: boolean; set: (value: boolean) => void }> = [
    { id: "privacy-cookies", label: "Uses cookies", checked: usesCookies, set: setUsesCookies },
    { id: "privacy-analytics", label: "Uses analytics", checked: usesAnalytics, set: setUsesAnalytics },
    { id: "privacy-forms", label: "Has contact forms", checked: hasContactForms, set: setHasContactForms },
    { id: "privacy-payments", label: "Accepts payments", checked: usesPayments, set: setUsesPayments },
  ];

  return (
    <div className="space-y-5">
      <Disclaimer>
        Build a website or app privacy policy from your company details. Toggle the features you
        actually use so the policy only mentions relevant data practices.
      </Disclaimer>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field id="privacy-site" label="Website or app name" value={siteName} onChange={setSiteName} placeholder="Example Notes" />
        <Field id="privacy-company" label="Company name" value={companyName} onChange={setCompanyName} placeholder="Example Labs" />
        <Field id="privacy-email" label="Contact email" type="email" value={contactEmail} onChange={setContactEmail} placeholder="privacy@example.com" />
        <Field id="privacy-url" label="Website URL" type="url" value={websiteUrl} onChange={setWebsiteUrl} placeholder="https://example.com" />
        <Field id="privacy-date" label="Effective date" type="date" value={effectiveDate} onChange={setEffectiveDate} />
      </div>
      <div className="flex flex-wrap gap-4">
        {toggles.map((toggle) => (
          <label key={toggle.id} htmlFor={toggle.id} className="flex items-center gap-2 text-sm text-[var(--text-primary)]">
            <input
              id={toggle.id}
              type="checkbox"
              checked={toggle.checked}
              onChange={(event) => toggle.set(event.target.checked)}
              className="h-4 w-4 accent-[var(--accent-primary)]"
            />
            {toggle.label}
          </label>
        ))}
      </div>
      {outcome.error && <ErrorAlert message={outcome.error} />}
      <GeneratedOutput
        title="Privacy policy"
        value={outcome.text}
        fileName="privacy-policy.md"
        emptyHint="Enter your site name, company, contact email, URL and effective date to generate the policy."
      />
      {outcome.text && (
        <Disclaimer>
          This is a general template, not legal advice. Review it against the privacy laws that
          apply to your business before publishing.
        </Disclaimer>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Terms and Conditions Generator                                      */
/* ------------------------------------------------------------------ */

export function TermsConditionsGenerator() {
  const [siteName, setSiteName] = useState("");
  const [companyName, setCompanyName] = useState("");
  const [contactEmail, setContactEmail] = useState("");
  const [websiteUrl, setWebsiteUrl] = useState("");
  const [effectiveDate, setEffectiveDate] = useState("");
  const [jurisdiction, setJurisdiction] = useState("");
  const [sellsProducts, setSellsProducts] = useState(false);
  const [allowsUserContent, setAllowsUserContent] = useState(false);

  const outcome = useMemo(() => {
    if (
      !siteName.trim() ||
      !companyName.trim() ||
      !contactEmail.trim() ||
      !websiteUrl.trim() ||
      !effectiveDate ||
      !jurisdiction.trim()
    ) {
      return { text: "", error: null };
    }
    try {
      return {
        text: generateTermsAndConditions({
          siteName,
          companyName,
          contactEmail,
          websiteUrl,
          effectiveDate,
          jurisdiction,
          sellsProducts,
          allowsUserContent,
        }),
        error: null,
      };
    } catch (error) {
      return {
        text: "",
        error: error instanceof Error ? error.message : "Could not generate the terms and conditions.",
      };
    }
  }, [
    allowsUserContent,
    companyName,
    contactEmail,
    effectiveDate,
    jurisdiction,
    sellsProducts,
    siteName,
    websiteUrl,
  ]);

  return (
    <div className="space-y-5">
      <Disclaimer>
        Create a terms and conditions draft for your website or app. The generator adapts the
        payment and user-content sections to the options you select.
      </Disclaimer>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field id="terms-site" label="Website or app name" value={siteName} onChange={setSiteName} placeholder="Example Notes" />
        <Field id="terms-company" label="Company name" value={companyName} onChange={setCompanyName} placeholder="Example Labs" />
        <Field id="terms-email" label="Contact email" type="email" value={contactEmail} onChange={setContactEmail} placeholder="legal@example.com" />
        <Field id="terms-url" label="Website URL" type="url" value={websiteUrl} onChange={setWebsiteUrl} placeholder="https://example.com" />
        <Field id="terms-date" label="Effective date" type="date" value={effectiveDate} onChange={setEffectiveDate} />
        <Field id="terms-jurisdiction" label="Governing jurisdiction" value={jurisdiction} onChange={setJurisdiction} placeholder="India" />
      </div>
      <div className="flex flex-wrap gap-4">
        <label htmlFor="terms-products" className="flex items-center gap-2 text-sm text-[var(--text-primary)]">
          <input
            id="terms-products"
            type="checkbox"
            checked={sellsProducts}
            onChange={(event) => setSellsProducts(event.target.checked)}
            className="h-4 w-4 accent-[var(--accent-primary)]"
          />
          Sells products or paid features
        </label>
        <label htmlFor="terms-content" className="flex items-center gap-2 text-sm text-[var(--text-primary)]">
          <input
            id="terms-content"
            type="checkbox"
            checked={allowsUserContent}
            onChange={(event) => setAllowsUserContent(event.target.checked)}
            className="h-4 w-4 accent-[var(--accent-primary)]"
          />
          Allows user-submitted content
        </label>
      </div>
      {outcome.error && <ErrorAlert message={outcome.error} />}
      <GeneratedOutput
        title="Terms and conditions"
        value={outcome.text}
        fileName="terms-and-conditions.md"
        emptyHint="Fill in your site details, effective date and jurisdiction to generate the terms."
      />
      {outcome.text && (
        <Disclaimer>
          This is a general template, not legal advice. Have a lawyer review it for your business
          and jurisdiction before publishing.
        </Disclaimer>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Rent Agreement Generator                                            */
/* ------------------------------------------------------------------ */

export function RentAgreementGenerator() {
  const [landlordName, setLandlordName] = useState("");
  const [tenantName, setTenantName] = useState("");
  const [propertyAddress, setPropertyAddress] = useState("");
  const [city, setCity] = useState("");
  const [monthlyRent, setMonthlyRent] = useState("");
  const [deposit, setDeposit] = useState("");
  const [startDate, setStartDate] = useState("");
  const [durationMonths, setDurationMonths] = useState("11");
  const [noticeDays, setNoticeDays] = useState("60");

  const outcome = useMemo(() => {
    if (
      !landlordName.trim() ||
      !tenantName.trim() ||
      !propertyAddress.trim() ||
      !city.trim() ||
      !monthlyRent.trim() ||
      !deposit.trim() ||
      !startDate
    ) {
      return { text: "", error: null };
    }
    try {
      return {
        text: generateRentAgreement({
          landlordName,
          tenantName,
          propertyAddress,
          city,
          monthlyRent: numberValue(monthlyRent),
          deposit: numberValue(deposit),
          startDate,
          durationMonths: numberValue(durationMonths),
          noticeDays: numberValue(noticeDays),
        }),
        error: null,
      };
    } catch (error) {
      return {
        text: "",
        error: error instanceof Error ? error.message : "Could not generate the rent agreement.",
      };
    }
  }, [
    city,
    deposit,
    durationMonths,
    landlordName,
    monthlyRent,
    noticeDays,
    propertyAddress,
    startDate,
    tenantName,
  ]);

  return (
    <div className="space-y-5">
      <Disclaimer>
        Draft a residential leave-and-licence or rent agreement with rent, security deposit,
        duration and notice period. Nothing is stored or uploaded.
      </Disclaimer>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field id="rent-landlord" label="Landlord name" value={landlordName} onChange={setLandlordName} placeholder="Ramesh Kumar" />
        <Field id="rent-tenant" label="Tenant name" value={tenantName} onChange={setTenantName} placeholder="Priya Sharma" />
        <Field id="rent-address" label="Property address" value={propertyAddress} onChange={setPropertyAddress} placeholder="Flat 4B, Lake View" />
        <Field id="rent-city" label="City" value={city} onChange={setCity} placeholder="Bengaluru" />
        <Field id="rent-amount" label="Monthly rent (₹)" type="number" min="1" value={monthlyRent} onChange={setMonthlyRent} placeholder="28000" />
        <Field id="rent-deposit" label="Security deposit (₹)" type="number" min="1" value={deposit} onChange={setDeposit} placeholder="150000" />
        <Field id="rent-start" label="Start date" type="date" value={startDate} onChange={setStartDate} />
        <Field id="rent-duration" label="Duration (months)" type="number" min="1" max="120" value={durationMonths} onChange={setDurationMonths} placeholder="11" />
        <Field id="rent-notice" label="Notice period (days)" type="number" min="0" max="180" value={noticeDays} onChange={setNoticeDays} placeholder="60" />
      </div>
      {outcome.error && <ErrorAlert message={outcome.error} />}
      <GeneratedOutput
        title="Rent agreement"
        value={outcome.text}
        fileName="rent-agreement.md"
        emptyHint="Enter the landlord, tenant, property and rent details to generate the agreement draft."
      />
      {outcome.text && (
        <Disclaimer>
          This is a general template, not legal advice. Adapt it to local stamp duty and
          registration requirements before signing.
        </Disclaimer>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Freelance Contract Generator                                        */
/* ------------------------------------------------------------------ */

export function FreelanceContractGenerator() {
  const [freelancerName, setFreelancerName] = useState("");
  const [clientName, setClientName] = useState("");
  const [projectScope, setProjectScope] = useState("");
  const [deliverables, setDeliverables] = useState("");
  const [totalFee, setTotalFee] = useState("");
  const [advancePercent, setAdvancePercent] = useState("50");
  const [startDate, setStartDate] = useState("");
  const [deliveryDate, setDeliveryDate] = useState("");
  const [jurisdiction, setJurisdiction] = useState("");
  const [revisionRounds, setRevisionRounds] = useState("2");

  const outcome = useMemo(() => {
    if (
      !freelancerName.trim() ||
      !clientName.trim() ||
      !projectScope.trim() ||
      !deliverables.trim() ||
      !totalFee.trim() ||
      !startDate ||
      !deliveryDate ||
      !jurisdiction.trim()
    ) {
      return { text: "", error: null };
    }
    try {
      return {
        text: generateFreelanceContract({
          freelancerName,
          clientName,
          projectScope,
          deliverables,
          totalFee: numberValue(totalFee),
          advancePercent: numberValue(advancePercent),
          startDate,
          deliveryDate,
          jurisdiction,
          revisionRounds: numberValue(revisionRounds),
        }),
        error: null,
      };
    } catch (error) {
      return {
        text: "",
        error: error instanceof Error ? error.message : "Could not generate the freelance contract.",
      };
    }
  }, [
    advancePercent,
    clientName,
    deliverables,
    deliveryDate,
    freelancerName,
    jurisdiction,
    projectScope,
    revisionRounds,
    startDate,
    totalFee,
  ]);

  return (
    <div className="space-y-5">
      <Disclaimer>
        Create a freelance services agreement covering scope, deliverables, fees, revisions,
        intellectual property and confidentiality.
      </Disclaimer>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field id="free-client" label="Client name" value={clientName} onChange={setClientName} placeholder="Nova Foods" />
        <Field id="free-freelancer" label="Freelancer name" value={freelancerName} onChange={setFreelancerName} placeholder="Asha Rao" />
        <Field id="free-start" label="Start date" type="date" value={startDate} onChange={setStartDate} />
        <Field id="free-delivery" label="Delivery date" type="date" value={deliveryDate} onChange={setDeliveryDate} />
        <Field id="free-fee" label="Total fee (₹)" type="number" min="1" value={totalFee} onChange={setTotalFee} placeholder="80000" />
        <Field id="free-advance" label="Advance (%)" type="number" min="0" max="100" value={advancePercent} onChange={setAdvancePercent} placeholder="50" />
        <Field id="free-revisions" label="Revision rounds" type="number" min="0" max="20" value={revisionRounds} onChange={setRevisionRounds} placeholder="2" />
        <Field id="free-jurisdiction" label="Governing jurisdiction" value={jurisdiction} onChange={setJurisdiction} placeholder="Bengaluru, India" />
      </div>
      <div className="space-y-1.5">
        <label htmlFor="free-scope" className={labelClass}>
          Project scope
        </label>
        <textarea
          id="free-scope"
          rows={2}
          value={projectScope}
          onChange={(event) => setProjectScope(event.target.value)}
          placeholder="Design and build a responsive landing page"
          className={textareaClass}
        />
      </div>
      <div className="space-y-1.5">
        <label htmlFor="free-deliverables" className={labelClass}>
          Deliverables
        </label>
        <textarea
          id="free-deliverables"
          rows={2}
          value={deliverables}
          onChange={(event) => setDeliverables(event.target.value)}
          placeholder="Figma file, responsive HTML and CSS"
          className={textareaClass}
        />
      </div>
      {outcome.error && <ErrorAlert message={outcome.error} />}
      <GeneratedOutput
        title="Freelance services agreement"
        value={outcome.text}
        fileName="freelance-contract.md"
        emptyHint="Fill in the client, freelancer, scope, deliverables and fee to generate the contract."
      />
      {outcome.text && (
        <Disclaimer>
          This is a general template, not legal advice. Review it with a qualified lawyer before
          signing.
        </Disclaimer>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Legal Notice Generator                                              */
/* ------------------------------------------------------------------ */

export function LegalNoticeGenerator() {
  const [senderName, setSenderName] = useState("");
  const [senderAddress, setSenderAddress] = useState("");
  const [recipientName, setRecipientName] = useState("");
  const [recipientAddress, setRecipientAddress] = useState("");
  const [subject, setSubject] = useState("");
  const [facts, setFacts] = useState("");
  const [demand, setDemand] = useState("");
  const [responseDays, setResponseDays] = useState("15");
  const [noticeDate, setNoticeDate] = useState("");
  const [advocateName, setAdvocateName] = useState("");

  const outcome = useMemo(() => {
    if (
      !senderName.trim() ||
      !senderAddress.trim() ||
      !recipientName.trim() ||
      !recipientAddress.trim() ||
      !subject.trim() ||
      !facts.trim() ||
      !demand.trim() ||
      !noticeDate
    ) {
      return { text: "", error: null };
    }
    try {
      return {
        text: generateLegalNotice({
          senderName,
          senderAddress,
          recipientName,
          recipientAddress,
          subject,
          facts,
          demand,
          responseDays: numberValue(responseDays),
          noticeDate,
          advocateName,
        }),
        error: null,
      };
    } catch (error) {
      return {
        text: "",
        error: error instanceof Error ? error.message : "Could not generate the legal notice.",
      };
    }
  }, [
    advocateName,
    demand,
    facts,
    noticeDate,
    recipientAddress,
    recipientName,
    responseDays,
    senderAddress,
    senderName,
    subject,
  ]);

  return (
    <div className="space-y-5">
      <Disclaimer>
        Format a legal notice with the sender, recipient, facts, demand and response deadline.
        Review the final draft carefully and send it in a way that creates proof of delivery.
      </Disclaimer>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field id="notice-sender" label="Sender name" value={senderName} onChange={setSenderName} placeholder="Neha Verma" />
        <Field id="notice-sender-address" label="Sender address" value={senderAddress} onChange={setSenderAddress} placeholder="12 Park Street, Pune" />
        <Field id="notice-recipient" label="Recipient name" value={recipientName} onChange={setRecipientName} placeholder="Orbit Traders" />
        <Field id="notice-recipient-address" label="Recipient address" value={recipientAddress} onChange={setRecipientAddress} placeholder="45 Market Road, Pune" />
        <Field id="notice-date" label="Notice date" type="date" value={noticeDate} onChange={setNoticeDate} />
        <Field id="notice-days" label="Response period (days)" type="number" min="1" max="60" value={responseDays} onChange={setResponseDays} placeholder="15" />
        <Field id="notice-advocate" label="Advocate name (optional)" value={advocateName} onChange={setAdvocateName} placeholder="Adv. R. Mehta" />
        <Field id="notice-subject" label="Subject" value={subject} onChange={setSubject} placeholder="Recovery of overdue invoice payment" />
      </div>
      <div className="space-y-1.5">
        <label htmlFor="notice-facts" className={labelClass}>
          Facts
        </label>
        <textarea
          id="notice-facts"
          rows={3}
          value={facts}
          onChange={(event) => setFacts(event.target.value)}
          placeholder="Invoice INV-204 dated 1 December 2025 for ₹75,000 remains unpaid."
          className={textareaClass}
        />
      </div>
      <div className="space-y-1.5">
        <label htmlFor="notice-demand" className={labelClass}>
          Demand
        </label>
        <textarea
          id="notice-demand"
          rows={2}
          value={demand}
          onChange={(event) => setDemand(event.target.value)}
          placeholder="pay ₹75,000 along with interest within the stated period"
          className={textareaClass}
        />
      </div>
      {outcome.error && <ErrorAlert message={outcome.error} />}
      <GeneratedOutput
        title="Legal notice draft"
        value={outcome.text}
        fileName="legal-notice.md"
        emptyHint="Fill in the parties, subject, facts and demand to generate the notice."
      />
      {outcome.text && (
        <Disclaimer>
          This is a general template, not legal advice. Consult a lawyer before sending a notice or
          taking legal action.
        </Disclaimer>
      )}
    </div>
  );
}
