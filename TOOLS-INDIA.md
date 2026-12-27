# TOOLS-INDIA.md — India-specific tools

India-specific tool ideas that can be built without a server, grouped by need, with where each runs (Browser or Hybrid). Names are plain search phrases (see `TOOLS-SEO.md` section 1.1). Tools marked ✅ are already listed in `TOOLS-ALL.md`; do not add them twice. Add the new ones to `TOOLS-ALL.md` and the registry in the same change, with a card preview from `TOOL-CARDS.md`.

**328 entries to build.** Browser 320, Hybrid 8. Of these, 110 are already listed in `TOOLS-ALL.md` (planned, not built) and 218 are new.

**Already built, do not add again:** `gst-calculator`, `reverse-gst-calculator`, `gst-invoice-generator`, `quotation-generator`, `delivery-challan-generator`, `credit-note-generator`, `amount-in-words-converter`, the HSN/SAC finder (live slug `hsn-sac-code-finder`, so `hsn-code-finder` and `sac-code-finder` are not needed), and the GSTIN checker (`gstin-validator`). Check `src/config/tools.ts` for anything else already built before starting a tool.

**Removed from this file:** 24 backend tools (see `TOOLS-ALL.md`) and the tools already built (listed above).

## Rules for India tools

1. **Data goes in one place.** Tax slabs, GST rates, HSN codes, exam photo sizes, state electricity slabs, stamp duty and road tax change often. Keep each in a single data file (for example `src/data/india/gst-rates.ts`) with `financialYear` and `lastUpdated`. The page shows "Rates as of {date}". Do not hard-code numbers inside components.
2. **Review dates.** Tax and GST data: every February after the Budget and whenever a notification changes rates. Exam photo specs: each exam cycle. Holiday and due-date calendars: every January. Put the review dates in the data file as a comment.
3. **Land units vary.** A bigha, biswa, gaj and similar units differ by state and sometimes by district. Every land converter must show which value it assumes, let the user type their own factor, and say the result is an estimate and not a legal measurement. Source default values from official state land records, and record the source in the data file.
4. **Not advice.** Tax, loan, insurance, legal and health tools show a short notice: "For general information. Not tax, legal or medical advice." No tool tells the user what to buy or invest in.
5. **No official documents.** Do not build tools that generate documents that normally come from a government office or a signed issuer (Form 16, income or caste certificates, marksheets, bank statements, GST or PAN cards). Templates and explainers are fine; forgeable look-alikes are not.
6. **Sensitive numbers stay in the browser.** Aadhaar, PAN, bank and UPI details are checked for format only (for example the Verhoeff checksum), never sent anywhere, never saved, and never put in a URL.
7. **Regulated lookups need official access.** PAN, vehicle, challan, e-invoice and e-way bill tools need official APIs, credentials, user consent and a privacy notice. Do not scrape.
8. **Languages.** English first. Hindi and other Indian languages can come later as separate pages with `hreflang`, written by a person who reads the language, not machine-translated.
9. **Presets share engines.** State-wise bigha pages, exam photo pages and `ist-to-*` pages reuse one engine each; every page still needs its own original intro and FAQ.
10. **Phase.** Ship the Browser tools first. Hybrid next, with the browser path first.

## Highest-value first batch (suggested)

Land converters (`bigha-to-sq-ft`, `gaj-to-sq-ft`, `acre-to-guntha`, `land-area-converter-india`), `income-tax-calculator-india`, `old-vs-new-tax-regime-calculator`, `hra-calculator`, `emi-calculator`, `sip-calculator`, `cgpa-to-percentage-calculator`, `indian-number-format-converter`, the exam and Aadhaar/PAN photo resizers, `upi-qr-code-generator`, and `krutidev-to-unicode`. These have steady Indian search demand and run fully in the browser. Check real volume in Search Console and a keyword tool before building the long tail.

## Land and property units (58)

| Slug | H1 | Runs | In catalog | Note |
|---|---|---|---|---|
| `land-area-converter-india` | Land Area Converter India | Browser | new | units differ by state and even district: show the assumed factor and let the user edit it |
| `bigha-to-sq-ft` | Bigha to Sq. Ft | Browser | new | units differ by state and even district: show the assumed factor and let the user edit it |
| `bigha-to-acre` | Bigha to Acre | Browser | new | units differ by state and even district: show the assumed factor and let the user edit it |
| `bigha-to-sq-m` | Bigha to Sq. m | Browser | new | units differ by state and even district: show the assumed factor and let the user edit it |
| `bigha-to-hectare` | Bigha to Hectare | Browser | new | units differ by state and even district: show the assumed factor and let the user edit it |
| `bigha-to-guntha` | Bigha to Guntha | Browser | new | units differ by state and even district: show the assumed factor and let the user edit it |
| `biswa-to-sq-ft` | Biswa to Sq. Ft | Browser | new | units differ by state and even district: show the assumed factor and let the user edit it |
| `biswa-to-bigha` | Biswa to Bigha | Browser | new | units differ by state and even district: show the assumed factor and let the user edit it |
| `gaj-to-sq-ft` | Gaj to Sq. Ft | Browser | new | units differ by state and even district: show the assumed factor and let the user edit it |
| `sq-yard-to-gaj` | Sq. Yard to Gaj | Browser | new | units differ by state and even district: show the assumed factor and let the user edit it |
| `gaj-to-sq-m` | Gaj to Sq. m | Browser | new | units differ by state and even district: show the assumed factor and let the user edit it |
| `guntha-to-sq-ft` | Guntha to Sq. Ft | Browser | new | units differ by state and even district: show the assumed factor and let the user edit it |
| `guntha-to-acre` | Guntha to Acre | Browser | new | units differ by state and even district: show the assumed factor and let the user edit it |
| `acre-to-guntha` | Acre to Guntha | Browser | new | units differ by state and even district: show the assumed factor and let the user edit it |
| `acre-to-bigha` | Acre to Bigha | Browser | new | units differ by state and even district: show the assumed factor and let the user edit it |
| `acre-to-hectare` | Acre to Hectare | Browser | new | units differ by state and even district: show the assumed factor and let the user edit it |
| `acre-to-sq-ft` | Acre to Sq. Ft | Browser | new | units differ by state and even district: show the assumed factor and let the user edit it |
| `hectare-to-acre` | Hectare to Acre | Browser | new | units differ by state and even district: show the assumed factor and let the user edit it |
| `hectare-to-bigha` | Hectare to Bigha | Browser | new | units differ by state and even district: show the assumed factor and let the user edit it |
| `kanal-to-marla` | Kanal to Marla | Browser | new | units differ by state and even district: show the assumed factor and let the user edit it |
| `kanal-to-sq-ft` | Kanal to Sq. Ft | Browser | new | units differ by state and even district: show the assumed factor and let the user edit it |
| `marla-to-sq-ft` | Marla to Sq. Ft | Browser | new | units differ by state and even district: show the assumed factor and let the user edit it |
| `katha-to-sq-ft` | Katha to Sq. Ft | Browser | new | units differ by state and even district: show the assumed factor and let the user edit it |
| `cent-to-sq-ft` | Cent to Sq. Ft | Browser | new | units differ by state and even district: show the assumed factor and let the user edit it |
| `cent-to-acre` | Cent to Acre | Browser | new | units differ by state and even district: show the assumed factor and let the user edit it |
| `ground-to-sq-ft` | Ground to Sq. Ft | Browser | new | units differ by state and even district: show the assumed factor and let the user edit it |
| `are-to-sq-m` | Are to Sq. m | Browser | new | units differ by state and even district: show the assumed factor and let the user edit it |
| `decimal-to-sq-ft` | Decimal to Sq. Ft | Browser | new | units differ by state and even district: show the assumed factor and let the user edit it |
| `dhur-to-sq-ft` | Dhur to Sq. Ft | Browser | new | units differ by state and even district: show the assumed factor and let the user edit it |
| `killa-to-acre` | Killa to Acre | Browser | new | units differ by state and even district: show the assumed factor and let the user edit it |
| `aankadam-to-sq-ft` | Aankadam to Sq. Ft | Browser | new | units differ by state and even district: show the assumed factor and let the user edit it |
| `sq-ft-to-gaj` | Sq. Ft to Gaj | Browser | new | units differ by state and even district: show the assumed factor and let the user edit it |
| `sq-ft-to-bigha` | Sq. Ft to Bigha | Browser | new | units differ by state and even district: show the assumed factor and let the user edit it |
| `sq-m-to-sq-ft` | Sq. m to Sq. Ft | Browser | ✅ | units differ by state and even district: show the assumed factor and let the user edit it |
| `sq-ft-to-cent` | Sq. Ft to Cent | Browser | new | units differ by state and even district: show the assumed factor and let the user edit it |
| `sq-ft-to-guntha` | Sq. Ft to Guntha | Browser | new | units differ by state and even district: show the assumed factor and let the user edit it |
| `bigha-to-sq-ft-uttar-pradesh` | Bigha to Sq. Ft Uttar Pradesh | Browser | new | units differ by state and even district: show the assumed factor and let the user edit it |
| `bigha-to-sq-ft-rajasthan` | Bigha to Sq. Ft Rajasthan | Browser | new | units differ by state and even district: show the assumed factor and let the user edit it |
| `bigha-to-sq-ft-punjab` | Bigha to Sq. Ft Punjab | Browser | new | units differ by state and even district: show the assumed factor and let the user edit it |
| `bigha-to-sq-ft-haryana` | Bigha to Sq. Ft Haryana | Browser | new | units differ by state and even district: show the assumed factor and let the user edit it |
| `bigha-to-sq-ft-gujarat` | Bigha to Sq. Ft Gujarat | Browser | new | units differ by state and even district: show the assumed factor and let the user edit it |
| `bigha-to-sq-ft-bihar` | Bigha to Sq. Ft Bihar | Browser | new | units differ by state and even district: show the assumed factor and let the user edit it |
| `bigha-to-sq-ft-west-bengal` | Bigha to Sq. Ft West Bengal | Browser | new | units differ by state and even district: show the assumed factor and let the user edit it |
| `bigha-to-sq-ft-assam` | Bigha to Sq. Ft Assam | Browser | new | units differ by state and even district: show the assumed factor and let the user edit it |
| `bigha-to-sq-ft-himachal-pradesh` | Bigha to Sq. Ft Himachal Pradesh | Browser | new | units differ by state and even district: show the assumed factor and let the user edit it |
| `carpet-area-to-super-built-up-calculator` | Carpet Area to Super Built Up Calculator | Browser | new | rates are state-specific data: one data file, 'last updated' shown |
| `super-built-up-to-carpet-area-calculator` | Super Built Up to Carpet Area Calculator | Browser | new | rates are state-specific data: one data file, 'last updated' shown |
| `square-feet-calculator` | Square Feet Calculator | Browser | new | rates are state-specific data: one data file, 'last updated' shown |
| `property-price-per-sq-ft-calculator` | Property Price per Sq. Ft Calculator | Browser | new | rates are state-specific data: one data file, 'last updated' shown |
| `house-construction-cost-calculator` | House Construction Cost Calculator | Browser | new | rates are state-specific data: one data file, 'last updated' shown |
| `rental-yield-calculator` | Rental Yield Calculator | Browser | new | rates are state-specific data: one data file, 'last updated' shown |
| `property-tax-calculator` | Property Tax Calculator | Browser | new | rates are state-specific data: one data file, 'last updated' shown |
| `registration-fee-calculator` | Registration Fee Calculator | Browser | new | rates are state-specific data: one data file, 'last updated' shown |
| `stamp-duty-calculator` | Stamp Duty Calculator | Browser | ✅ | rates are state-specific data: one data file, 'last updated' shown |
| `capital-gains-on-property-calculator` | Capital Gains on Property Calculator | Browser | new | rates are state-specific data: one data file, 'last updated' shown |
| `plot-area-calculator` | Plot Area Calculator | Browser | ✅ | rates are state-specific data: one data file, 'last updated' shown |
| `rent-vs-buy-calculator` | Rent vs Buy Calculator | Browser | ✅ | rates are state-specific data: one data file, 'last updated' shown |
| `home-loan-eligibility-calculator` | Home Loan Eligibility Calculator | Browser | new | rates are state-specific data: one data file, 'last updated' shown |

## Traditional units (25)

| Slug | H1 | Runs | In catalog | Note |
|---|---|---|---|---|
| `tola-to-gram` | Tola to Gram | Browser | new |  |
| `tola-to-kg` | Tola to kg | Browser | new |  |
| `gram-to-tola` | Gram to Tola | Browser | new |  |
| `gold-weight-converter` | Gold Weight Converter | Browser | new |  |
| `ratti-to-gram` | Ratti to Gram | Browser | new |  |
| `masha-to-gram` | Masha to Gram | Browser | new |  |
| `seer-to-kg` | Seer to kg | Browser | new |  |
| `maund-to-kg` | Maund to kg | Browser | new |  |
| `quintal-to-kg` | Quintal to kg | Browser | new |  |
| `kg-to-quintal` | kg to Quintal | Browser | new |  |
| `ton-to-quintal` | Ton to Quintal | Browser | new |  |
| `gaj-to-meter` | Gaj to Meter | Browser | new |  |
| `gaj-to-feet` | Gaj to Feet | Browser | new |  |
| `kos-to-km` | Kos to km | Browser | new |  |
| `km-to-kos` | km to Kos | Browser | new |  |
| `hath-to-cm` | Hath to cm | Browser | new |  |
| `indian-cooking-measurement-converter` | Indian Cooking Measurement Converter | Browser | new |  |
| `katori-to-ml` | Katori to Ml | Browser | new |  |
| `indian-number-format-converter` | Indian Number Format Converter | Browser | new |  |
| `lakh-to-crore` | Lakh to Crore | Browser | new |  |
| `crore-to-lakh` | Crore to Lakh | Browser | new |  |
| `lakh-to-thousand` | Lakh to Thousand | Browser | new |  |
| `rupees-to-lakh-converter` | Rupees to Lakh Converter | Browser | new |  |
| `amount-in-words-hindi` | Amount in Words Hindi | Browser | new |  |
| `cheque-amount-in-words-converter` | Cheque Amount in Words Converter | Browser | new |  |

## Tax and savings (India) (59)

| Slug | H1 | Runs | In catalog | Note |
|---|---|---|---|---|
| `income-tax-calculator-india` | Income Tax Calculator India | Browser | ✅ | tax slabs and rates change every budget: keep them in one data file with the financial year and 'last updated' shown |
| `old-vs-new-tax-regime-calculator` | Old vs New Tax Regime Calculator | Browser | ✅ | tax slabs and rates change every budget: keep them in one data file with the financial year and 'last updated' shown |
| `new-tax-regime-calculator` | New Tax Regime Calculator | Browser | new | tax slabs and rates change every budget: keep them in one data file with the financial year and 'last updated' shown |
| `old-tax-regime-calculator` | Old Tax Regime Calculator | Browser | new | tax slabs and rates change every budget: keep them in one data file with the financial year and 'last updated' shown |
| `section-80c-calculator` | Section 80c Calculator | Browser | new | tax slabs and rates change every budget: keep them in one data file with the financial year and 'last updated' shown |
| `section-80d-limit-calculator` | Section 80d Limit Calculator | Browser | new | tax slabs and rates change every budget: keep them in one data file with the financial year and 'last updated' shown |
| `surcharge-calculator` | Surcharge Calculator | Browser | new | tax slabs and rates change every budget: keep them in one data file with the financial year and 'last updated' shown |
| `tax-slab-finder` | Tax Slab Finder | Browser | new | tax slabs and rates change every budget: keep them in one data file with the financial year and 'last updated' shown |
| `hra-calculator` | HRA Calculator | Browser | ✅ | tax slabs and rates change every budget: keep them in one data file with the financial year and 'last updated' shown |
| `hra-exemption-calculator` | HRA Exemption Calculator | Browser | new | tax slabs and rates change every budget: keep them in one data file with the financial year and 'last updated' shown |
| `gratuity-calculator` | Gratuity Calculator | Browser | ✅ | tax slabs and rates change every budget: keep them in one data file with the financial year and 'last updated' shown |
| `epf-calculator` | EPF Calculator | Browser | ✅ | tax slabs and rates change every budget: keep them in one data file with the financial year and 'last updated' shown |
| `epf-interest-calculator` | EPF Interest Calculator | Browser | new | tax slabs and rates change every budget: keep them in one data file with the financial year and 'last updated' shown |
| `vpf-calculator` | VPF Calculator | Browser | new | tax slabs and rates change every budget: keep them in one data file with the financial year and 'last updated' shown |
| `nps-calculator` | NPS Calculator | Browser | ✅ | tax slabs and rates change every budget: keep them in one data file with the financial year and 'last updated' shown |
| `nps-tax-benefit-calculator` | NPS Tax Benefit Calculator | Browser | new | tax slabs and rates change every budget: keep them in one data file with the financial year and 'last updated' shown |
| `atal-pension-calculator` | Atal Pension Calculator | Browser | new | tax slabs and rates change every budget: keep them in one data file with the financial year and 'last updated' shown |
| `ssy-calculator` | SSY Calculator | Browser | ✅ | tax slabs and rates change every budget: keep them in one data file with the financial year and 'last updated' shown |
| `ppf-calculator` | PPF Calculator | Browser | ✅ | tax slabs and rates change every budget: keep them in one data file with the financial year and 'last updated' shown |
| `nsc-calculator` | NSC Calculator | Browser | ✅ | tax slabs and rates change every budget: keep them in one data file with the financial year and 'last updated' shown |
| `kvp-calculator` | KVP Calculator | Browser | new | tax slabs and rates change every budget: keep them in one data file with the financial year and 'last updated' shown |
| `senior-citizen-savings-scheme-calculator` | Senior Citizen Savings Scheme Calculator | Browser | new | tax slabs and rates change every budget: keep them in one data file with the financial year and 'last updated' shown |
| `post-office-mis-calculator` | Post Office MIS Calculator | Browser | new | tax slabs and rates change every budget: keep them in one data file with the financial year and 'last updated' shown |
| `post-office-td-calculator` | Post Office TD Calculator | Browser | new | tax slabs and rates change every budget: keep them in one data file with the financial year and 'last updated' shown |
| `post-office-rd-calculator` | Post Office RD Calculator | Browser | new | tax slabs and rates change every budget: keep them in one data file with the financial year and 'last updated' shown |
| `tax-saving-fd-calculator` | Tax Saving FD Calculator | Browser | new | tax slabs and rates change every budget: keep them in one data file with the financial year and 'last updated' shown |
| `professional-tax-calculator` | Professional Tax Calculator | Browser | new | tax slabs and rates change every budget: keep them in one data file with the financial year and 'last updated' shown |
| `advance-tax-calculator` | Advance Tax Calculator | Browser | ✅ | tax slabs and rates change every budget: keep them in one data file with the financial year and 'last updated' shown |
| `capital-gains-tax-calculator` | Capital Gains Tax Calculator | Browser | ✅ | tax slabs and rates change every budget: keep them in one data file with the financial year and 'last updated' shown |
| `tds-calculator` | TDS Calculator | Browser | ✅ | tax slabs and rates change every budget: keep them in one data file with the financial year and 'last updated' shown |
| `tds-on-rent-calculator` | TDS on Rent Calculator | Browser | new | tax slabs and rates change every budget: keep them in one data file with the financial year and 'last updated' shown |
| `tds-section-finder` | TDS Section Finder | Browser | new | tax slabs and rates change every budget: keep them in one data file with the financial year and 'last updated' shown |
| `tds-rate-chart` | TDS Rate Chart | Browser | new | tax slabs and rates change every budget: keep them in one data file with the financial year and 'last updated' shown |
| `tcs-calculator` | TCS Calculator | Browser | ✅ | tax slabs and rates change every budget: keep them in one data file with the financial year and 'last updated' shown |
| `esop-tax-calculator` | Esop Tax Calculator | Browser | new | tax slabs and rates change every budget: keep them in one data file with the financial year and 'last updated' shown |
| `epf-withdrawal-tax-calculator` | EPF Withdrawal Tax Calculator | Browser | new | tax slabs and rates change every budget: keep them in one data file with the financial year and 'last updated' shown |
| `salary-calculator-india` | Salary Calculator India | Browser | ✅ | tax slabs and rates change every budget: keep them in one data file with the financial year and 'last updated' shown |
| `in-hand-salary-calculator` | In Hand Salary Calculator | Browser | ✅ | tax slabs and rates change every budget: keep them in one data file with the financial year and 'last updated' shown |
| `ctc-calculator` | CTC Calculator | Browser | ✅ | tax slabs and rates change every budget: keep them in one data file with the financial year and 'last updated' shown |
| `financial-year-calculator` | Financial Year Calculator | Browser | new | tax slabs and rates change every budget: keep them in one data file with the financial year and 'last updated' shown |
| `assessment-year-finder` | Assessment Year Finder | Browser | new | tax slabs and rates change every budget: keep them in one data file with the financial year and 'last updated' shown |
| `gold-making-charges-calculator` | Gold Making Charges Calculator | Browser | new |  |
| `gold-purity-karat-calculator` | Gold Purity Karat Calculator | Browser | new |  |
| `jewellery-price-calculator` | Jewellery Price Calculator | Browser | new |  |
| `gold-loan-calculator` | Gold Loan Calculator | Browser | ✅ |  |
| `sip-calculator` | SIP Calculator | Browser | ✅ |  |
| `step-up-sip-calculator` | Step Up SIP Calculator | Browser | ✅ |  |
| `swp-calculator` | Swp Calculator | Browser | ✅ |  |
| `lumpsum-calculator` | Lumpsum Calculator | Browser | ✅ |  |
| `mutual-fund-returns-calculator` | Mutual Fund Returns Calculator | Browser | ✅ |  |
| `fd-calculator` | FD Calculator | Browser | ✅ |  |
| `rd-calculator` | RD Calculator | Browser | ✅ |  |
| `emi-calculator` | EMI Calculator | Browser | ✅ |  |
| `home-loan-emi-calculator` | Home Loan EMI Calculator | Browser | ✅ |  |
| `car-loan-emi-calculator` | Car Loan EMI Calculator | Browser | ✅ |  |
| `personal-loan-emi-calculator` | Personal Loan EMI Calculator | Browser | ✅ |  |
| `education-loan-emi-calculator` | Education Loan EMI Calculator | Browser | ✅ |  |
| `credit-card-emi-calculator` | Credit Card EMI Calculator | Browser | ✅ |  |
| `loan-prepayment-calculator` | Loan Prepayment Calculator | Browser | ✅ |  |

## GST and business (India) (29)

| Slug | H1 | Runs | In catalog | Note |
|---|---|---|---|---|
| `tax-invoice-generator` | Tax Invoice Generator | Browser | ✅ | GST rates and HSN data: one data file, 'last updated' shown |
| `proforma-invoice-generator` | Proforma Invoice Generator | Browser | ✅ | GST rates and HSN data: one data file, 'last updated' shown |
| `bill-of-supply-generator` | Bill of Supply Generator | Browser | ✅ | GST rates and HSN data: one data file, 'last updated' shown |
| `invoice-generator` | Invoice Generator | Browser | ✅ | GST rates and HSN data: one data file, 'last updated' shown |
| `freelance-invoice-generator-india` | Freelance Invoice Generator India | Browser | new | GST rates and HSN data: one data file, 'last updated' shown |
| `debit-note-generator` | Debit Note Generator | Browser | ✅ | GST rates and HSN data: one data file, 'last updated' shown |
| `purchase-order-generator` | Purchase Order Generator | Browser | ✅ | GST rates and HSN data: one data file, 'last updated' shown |
| `packing-list-generator` | Packing List Generator | Browser | ✅ | GST rates and HSN data: one data file, 'last updated' shown |
| `receipt-generator` | Receipt Generator | Browser | ✅ | GST rates and HSN data: one data file, 'last updated' shown |
| `rent-receipt-generator` | Rent Receipt Generator | Browser | ✅ | GST rates and HSN data: one data file, 'last updated' shown |
| `salary-slip-generator` | Salary Slip Generator | Browser | ✅ | GST rates and HSN data: one data file, 'last updated' shown |
| `gst-rate-finder` | GST Rate Finder | Browser | new | GST rates and HSN data: one data file, 'last updated' shown |
| `gst-state-code-list` | GST State Code List | Browser | new | GST rates and HSN data: one data file, 'last updated' shown |
| `gst-late-fee-calculator` | GST Late Fee Calculator | Browser | ✅ | GST rates and HSN data: one data file, 'last updated' shown |
| `gst-interest-calculator` | GST Interest Calculator | Browser | ✅ | GST rates and HSN data: one data file, 'last updated' shown |
| `composition-scheme-gst-calculator` | Composition Scheme GST Calculator | Browser | ✅ | GST rates and HSN data: one data file, 'last updated' shown |
| `reverse-charge-gst-calculator` | Reverse Charge GST Calculator | Browser | new | GST rates and HSN data: one data file, 'last updated' shown |
| `invoice-number-generator` | Invoice Number Generator | Browser | new | GST rates and HSN data: one data file, 'last updated' shown |
| `invoice-due-date-calculator` | Invoice Due Date Calculator | Browser | new | GST rates and HSN data: one data file, 'last updated' shown |
| `msme-late-payment-interest-calculator` | Msme Late Payment Interest Calculator | Browser | new | GST rates and HSN data: one data file, 'last updated' shown |
| `eway-bill-json-generator` | Eway Bill Json Generator | Browser | ✅ | GST rates and HSN data: one data file, 'last updated' shown |
| `barcode-label-maker` | Barcode Label Maker | Browser | ✅ | GST rates and HSN data: one data file, 'last updated' shown |
| `price-tag-generator` | Price Tag Generator | Browser | ✅ | GST rates and HSN data: one data file, 'last updated' shown |
| `pf-calculator` | Pf Calculator | Browser | ✅ | GST rates and HSN data: one data file, 'last updated' shown |
| `esi-calculator` | Esi Calculator | Browser | ✅ | GST rates and HSN data: one data file, 'last updated' shown |
| `bonus-calculator` | Bonus Calculator | Browser | ✅ | GST rates and HSN data: one data file, 'last updated' shown |
| `overtime-calculator` | Overtime Calculator | Browser | ✅ | GST rates and HSN data: one data file, 'last updated' shown |
| `leave-encashment-calculator` | Leave Encashment Calculator | Browser | ✅ | GST rates and HSN data: one data file, 'last updated' shown |
| `notice-period-calculator` | Notice Period Calculator | Browser | ✅ | GST rates and HSN data: one data file, 'last updated' shown |

## Government forms and exam photos (29)

| Slug | H1 | Runs | In catalog | Note |
|---|---|---|---|---|
| `passport-size-photo-maker` | Passport Size Photo Maker | Browser | ✅ | exam and form size rules change every cycle: keep specs in one data file with 'last verified' date |
| `passport-photo-resizer-india` | Passport Photo Resizer India | Browser | new | exam and form size rules change every cycle: keep specs in one data file with 'last verified' date |
| `aadhaar-photo-resizer` | Aadhaar Photo Resizer | Browser | ✅ | exam and form size rules change every cycle: keep specs in one data file with 'last verified' date |
| `pan-card-photo-resizer` | PAN Card Photo Resizer | Browser | ✅ | exam and form size rules change every cycle: keep specs in one data file with 'last verified' date |
| `pan-signature-resizer` | PAN Signature Resizer | Browser | new | exam and form size rules change every cycle: keep specs in one data file with 'last verified' date |
| `voter-id-photo-resizer` | Voter ID Photo Resizer | Browser | new | exam and form size rules change every cycle: keep specs in one data file with 'last verified' date |
| `driving-licence-photo-resizer` | Driving Licence Photo Resizer | Browser | ✅ | exam and form size rules change every cycle: keep specs in one data file with 'last verified' date |
| `ration-card-photo-resizer` | Ration Card Photo Resizer | Browser | new | exam and form size rules change every cycle: keep specs in one data file with 'last verified' date |
| `ssc-photo-signature-resizer` | SSC Photo Signature Resizer | Browser | new | exam and form size rules change every cycle: keep specs in one data file with 'last verified' date |
| `upsc-photo-resizer` | UPSC Photo Resizer | Browser | new | exam and form size rules change every cycle: keep specs in one data file with 'last verified' date |
| `neet-photo-resizer` | NEET Photo Resizer | Browser | new | exam and form size rules change every cycle: keep specs in one data file with 'last verified' date |
| `jee-photo-resizer` | JEE Photo Resizer | Browser | new | exam and form size rules change every cycle: keep specs in one data file with 'last verified' date |
| `gate-photo-resizer` | GATE Photo Resizer | Browser | new | exam and form size rules change every cycle: keep specs in one data file with 'last verified' date |
| `ibps-photo-resizer` | IBPS Photo Resizer | Browser | new | exam and form size rules change every cycle: keep specs in one data file with 'last verified' date |
| `sbi-po-photo-resizer` | SBI PO Photo Resizer | Browser | new | exam and form size rules change every cycle: keep specs in one data file with 'last verified' date |
| `rrb-photo-resizer` | RRB Photo Resizer | Browser | new | exam and form size rules change every cycle: keep specs in one data file with 'last verified' date |
| `exam-photo-resizer` | Exam Photo Resizer | Browser | ✅ | exam and form size rules change every cycle: keep specs in one data file with 'last verified' date |
| `signature-resizer-for-forms` | Signature Resizer for Forms | Browser | ✅ | exam and form size rules change every cycle: keep specs in one data file with 'last verified' date |
| `thumb-impression-resizer` | Thumb Impression Resizer | Browser | new | exam and form size rules change every cycle: keep specs in one data file with 'last verified' date |
| `join-photo-and-signature` | Join Photo and Signature | Browser | new | exam and form size rules change every cycle: keep specs in one data file with 'last verified' date |
| `resize-image-to-20kb` | Resize Image to 20KB | Browser | ✅ | exam and form size rules change every cycle: keep specs in one data file with 'last verified' date |
| `resize-image-to-50kb` | Resize Image to 50KB | Browser | ✅ | exam and form size rules change every cycle: keep specs in one data file with 'last verified' date |
| `resize-image-to-100kb` | Resize Image to 100KB | Browser | ✅ | exam and form size rules change every cycle: keep specs in one data file with 'last verified' date |
| `resize-image-to-200kb` | Resize Image to 200KB | Browser | ✅ | exam and form size rules change every cycle: keep specs in one data file with 'last verified' date |
| `compress-pdf-to-100kb` | Compress PDF to 100KB | Browser | ✅ | exam and form size rules change every cycle: keep specs in one data file with 'last verified' date |
| `compress-pdf-to-200kb` | Compress PDF to 200KB | Browser | ✅ | exam and form size rules change every cycle: keep specs in one data file with 'last verified' date |
| `compress-pdf-to-500kb` | Compress PDF to 500KB | Browser | ✅ | exam and form size rules change every cycle: keep specs in one data file with 'last verified' date |
| `document-scanner` | Document Scanner | Browser | new | exam and form size rules change every cycle: keep specs in one data file with 'last verified' date |
| `scan-document-to-pdf` | Scan Document to PDF | Browser | new | exam and form size rules change every cycle: keep specs in one data file with 'last verified' date |

## Documents and letters (India) (20)

| Slug | H1 | Runs | In catalog | Note |
|---|---|---|---|---|
| `offer-letter-generator` | Offer Letter Generator | Browser | ✅ | templates only, with a clear 'not legal advice' notice. Never build tools that make official government documents. |
| `experience-letter-generator` | Experience Letter Generator | Browser | ✅ | templates only, with a clear 'not legal advice' notice. Never build tools that make official government documents. |
| `relieving-letter-generator` | Relieving Letter Generator | Browser | ✅ | templates only, with a clear 'not legal advice' notice. Never build tools that make official government documents. |
| `appointment-letter-generator` | Appointment Letter Generator | Browser | ✅ | templates only, with a clear 'not legal advice' notice. Never build tools that make official government documents. |
| `resignation-letter-generator` | Resignation Letter Generator | Browser | ✅ | templates only, with a clear 'not legal advice' notice. Never build tools that make official government documents. |
| `salary-certificate-generator` | Salary Certificate Generator | Browser | ✅ | templates only, with a clear 'not legal advice' notice. Never build tools that make official government documents. |
| `leave-application-generator` | Leave Application Generator | Browser | new | templates only, with a clear 'not legal advice' notice. Never build tools that make official government documents. |
| `application-letter-generator` | Application Letter Generator | Browser | new | templates only, with a clear 'not legal advice' notice. Never build tools that make official government documents. |
| `school-leave-letter-generator` | School Leave Letter Generator | Browser | new | templates only, with a clear 'not legal advice' notice. Never build tools that make official government documents. |
| `noc-letter-generator` | Noc Letter Generator | Browser | new | templates only, with a clear 'not legal advice' notice. Never build tools that make official government documents. |
| `bonafide-certificate-generator` | Bonafide Certificate Generator | Browser | new | templates only, with a clear 'not legal advice' notice. Never build tools that make official government documents. |
| `rent-agreement-template` | Rent Agreement Template | Browser | ✅ | templates only, with a clear 'not legal advice' notice. Never build tools that make official government documents. |
| `nda-template` | Nda Template | Browser | ✅ | templates only, with a clear 'not legal advice' notice. Never build tools that make official government documents. |
| `cheque-writing-tool` | Cheque Writing Tool | Browser | new | templates only, with a clear 'not legal advice' notice. Never build tools that make official government documents. |
| `business-card-maker` | Business Card Maker | Browser | ✅ | templates only, with a clear 'not legal advice' notice. Never build tools that make official government documents. |
| `letterhead-maker` | Letterhead Maker | Browser | ✅ | templates only, with a clear 'not legal advice' notice. Never build tools that make official government documents. |
| `certificate-maker` | Certificate Maker | Browser | ✅ | templates only, with a clear 'not legal advice' notice. Never build tools that make official government documents. |
| `id-card-maker` | ID Card Maker | Browser | ✅ | templates only, with a clear 'not legal advice' notice. Never build tools that make official government documents. |
| `resume-builder` | Resume Builder | Browser | ✅ | templates only, with a clear 'not legal advice' notice. Never build tools that make official government documents. |
| `cover-letter-builder` | Cover Letter Builder | Browser | ✅ | templates only, with a clear 'not legal advice' notice. Never build tools that make official government documents. |

## Validators and reference (India) (13)

| Slug | H1 | Runs | In catalog | Note |
|---|---|---|---|---|
| `aadhaar-number-format-validator` | Aadhaar Number Format Validator | Browser | new | format and checksum checks only (for example Verhoeff for Aadhaar); never store or send the number |
| `pan-number-validator` | PAN Number Validator | Browser | ✅ | format and checksum checks only (for example Verhoeff for Aadhaar); never store or send the number |
| `ifsc-format-validator` | IFSC Format Validator | Browser | new | format and checksum checks only (for example Verhoeff for Aadhaar); never store or send the number |
| `upi-id-format-validator` | UPI ID Format Validator | Browser | new | format and checksum checks only (for example Verhoeff for Aadhaar); never store or send the number |
| `mobile-number-validator-india` | Mobile Number Validator India | Browser | new | format and checksum checks only (for example Verhoeff for Aadhaar); never store or send the number |
| `pin-code-validator` | PIN Code Validator | Browser | new | format and checksum checks only (for example Verhoeff for Aadhaar); never store or send the number |
| `vehicle-number-format-checker` | Vehicle Number Format Checker | Browser | new | format and checksum checks only (for example Verhoeff for Aadhaar); never store or send the number |
| `rto-code-list` | RTO Code List | Browser | new | format and checksum checks only (for example Verhoeff for Aadhaar); never store or send the number |
| `std-code-finder` | STD Code Finder | Browser | new | format and checksum checks only (for example Verhoeff for Aadhaar); never store or send the number |
| `indian-states-capitals-list` | Indian States Capitals List | Browser | new | format and checksum checks only (for example Verhoeff for Aadhaar); never store or send the number |
| `state-district-list` | State District List | Browser | new | format and checksum checks only (for example Verhoeff for Aadhaar); never store or send the number |
| `pincode-finder` | Pincode Finder | Hybrid | new | static dataset loaded on demand as a lazy file; split by region to keep it small |
| `ifsc-code-finder` | IFSC Code Finder | Hybrid | new | static dataset loaded on demand as a lazy file; split by region to keep it small |

## UPI and payments (5)

| Slug | H1 | Runs | In catalog | Note |
|---|---|---|---|---|
| `upi-qr-code-generator` | UPI QR Code Generator | Browser | ✅ |  |
| `upi-payment-link-generator` | UPI Payment Link Generator | Browser | new |  |
| `upi-qr-with-amount-generator` | UPI QR with Amount Generator | Browser | new |  |
| `whatsapp-payment-link-generator` | Whatsapp Payment Link Generator | Browser | new |  |
| `payment-reminder-message-generator` | Payment Reminder Message Generator | Browser | new |  |

## Education (India) (15)

| Slug | H1 | Runs | In catalog | Note |
|---|---|---|---|---|
| `cgpa-to-percentage-calculator` | CGPA to Percentage Calculator | Browser | ✅ | grading rules differ by board and university: show the formula used |
| `percentage-to-cgpa-calculator` | Percentage to CGPA Calculator | Browser | ✅ | grading rules differ by board and university: show the formula used |
| `sgpa-to-percentage-calculator` | SGPA to Percentage Calculator | Browser | ✅ | grading rules differ by board and university: show the formula used |
| `sgpa-calculator` | SGPA Calculator | Browser | new | grading rules differ by board and university: show the formula used |
| `cbse-percentage-calculator` | CBSE Percentage Calculator | Browser | new | grading rules differ by board and university: show the formula used |
| `cbse-grade-point-calculator` | CBSE Grade Point Calculator | Browser | new | grading rules differ by board and university: show the formula used |
| `aggregate-percentage-calculator` | Aggregate Percentage Calculator | Browser | new | grading rules differ by board and university: show the formula used |
| `marks-percentage-calculator` | Marks Percentage Calculator | Browser | ✅ | grading rules differ by board and university: show the formula used |
| `marks-to-grade-converter` | Marks to Grade Converter | Browser | new | grading rules differ by board and university: show the formula used |
| `rank-to-percentile-calculator` | Rank to Percentile Calculator | Browser | new | grading rules differ by board and university: show the formula used |
| `neet-marks-calculator` | NEET Marks Calculator | Browser | new | grading rules differ by board and university: show the formula used |
| `attendance-calculator` | Attendance Calculator | Browser | ✅ | grading rules differ by board and university: show the formula used |
| `board-exam-countdown` | Board Exam Countdown | Browser | new | grading rules differ by board and university: show the formula used |
| `study-timer` | Study Timer | Browser | new | grading rules differ by board and university: show the formula used |
| `exam-timetable-maker` | Exam Timetable Maker | Browser | new | grading rules differ by board and university: show the formula used |

## Language and text (India) (31)

| Slug | H1 | Runs | In catalog | Note |
|---|---|---|---|---|
| `hindi-typing-tool` | Hindi Typing Tool | Browser | ✅ |  |
| `tamil-typing-tool` | Tamil Typing Tool | Browser | ✅ |  |
| `bengali-typing-tool` | Bengali Typing Tool | Browser | ✅ |  |
| `gujarati-typing-tool` | Gujarati Typing Tool | Browser | ✅ |  |
| `marathi-typing-tool` | Marathi Typing Tool | Browser | ✅ |  |
| `telugu-typing-tool` | Telugu Typing Tool | Browser | ✅ |  |
| `kannada-typing-tool` | Kannada Typing Tool | Browser | new |  |
| `malayalam-typing-tool` | Malayalam Typing Tool | Browser | new |  |
| `punjabi-typing-tool` | Punjabi Typing Tool | Browser | new |  |
| `devanagari-keyboard-online` | Devanagari Keyboard Online | Browser | new |  |
| `hindi-word-counter` | Hindi Word Counter | Browser | new |  |
| `hindi-font-converter` | Hindi Font Converter | Browser | ✅ |  |
| `krutidev-to-unicode` | Krutidev to Unicode | Browser | ✅ |  |
| `unicode-to-krutidev` | Unicode to Krutidev | Browser | ✅ |  |
| `mangal-to-krutidev` | Mangal to Krutidev | Browser | ✅ |  |
| `chanakya-to-unicode` | Chanakya to Unicode | Browser | ✅ |  |
| `english-to-roman-hindi` | English to Roman Hindi | Browser | ✅ |  |
| `number-to-words-in-hindi` | Number to Words in Hindi | Browser | ✅ |  |
| `number-to-words-in-tamil` | Number to Words in Tamil | Browser | new |  |
| `number-to-words-in-telugu` | Number to Words in Telugu | Browser | new |  |
| `number-to-words-in-marathi` | Number to Words in Marathi | Browser | new |  |
| `number-to-words-in-gujarati` | Number to Words in Gujarati | Browser | new |  |
| `number-to-words-in-bengali` | Number to Words in Bengali | Browser | new |  |
| `number-to-words-in-kannada` | Number to Words in Kannada | Browser | new |  |
| `number-to-words-in-malayalam` | Number to Words in Malayalam | Browser | new |  |
| `ocr-hindi` | OCR Hindi | Hybrid | ✅ | tesseract.js / browser voices; quality varies by device |
| `ocr-tamil` | OCR Tamil | Hybrid | ✅ | tesseract.js / browser voices; quality varies by device |
| `ocr-bengali` | OCR Bengali | Hybrid | ✅ | tesseract.js / browser voices; quality varies by device |
| `ocr-gujarati` | OCR Gujarati | Hybrid | new | tesseract.js / browser voices; quality varies by device |
| `hindi-text-to-speech` | Hindi Text to Speech | Hybrid | new | tesseract.js / browser voices; quality varies by device |
| `hindi-speech-to-text` | Hindi Speech to Text | Hybrid | new | tesseract.js / browser voices; quality varies by device |

## Date and time (India) (19)

| Slug | H1 | Runs | In catalog | Note |
|---|---|---|---|---|
| `indian-holiday-calendar` | Indian Holiday Calendar | Browser | new | holiday and due-date lists are yearly data: update every January and April |
| `financial-year-quarter-calculator` | Financial Year Quarter Calculator | Browser | new | holiday and due-date lists are yearly data: update every January and April |
| `gst-tds-due-dates-calendar` | GST TDS Due Dates Calendar | Browser | new | holiday and due-date lists are yearly data: update every January and April |
| `vikram-samvat-converter` | Vikram Samvat Converter | Browser | new | holiday and due-date lists are yearly data: update every January and April |
| `shaka-samvat-converter` | Shaka Samvat Converter | Browser | new | holiday and due-date lists are yearly data: update every January and April |
| `ist-to-utc` | IST to UTC | Browser | new | holiday and due-date lists are yearly data: update every January and April |
| `utc-to-ist` | UTC to IST | Browser | new | holiday and due-date lists are yearly data: update every January and April |
| `ist-to-est` | IST to EST | Browser | new | holiday and due-date lists are yearly data: update every January and April |
| `est-to-ist` | EST to IST | Browser | new | holiday and due-date lists are yearly data: update every January and April |
| `ist-to-pst` | IST to PST | Browser | new | holiday and due-date lists are yearly data: update every January and April |
| `pst-to-ist` | PST to IST | Browser | new | holiday and due-date lists are yearly data: update every January and April |
| `ist-to-gmt` | IST to GMT | Browser | new | holiday and due-date lists are yearly data: update every January and April |
| `gmt-to-ist` | GMT to IST | Browser | new | holiday and due-date lists are yearly data: update every January and April |
| `ist-to-uae-time` | IST to UAE Time | Browser | new | holiday and due-date lists are yearly data: update every January and April |
| `uae-to-ist-time` | UAE to IST Time | Browser | new | holiday and due-date lists are yearly data: update every January and April |
| `ist-to-singapore-time` | IST to Singapore Time | Browser | new | holiday and due-date lists are yearly data: update every January and April |
| `ist-to-aest` | IST to AEST | Browser | new | holiday and due-date lists are yearly data: update every January and April |
| `cst-to-ist` | CST to IST | Browser | new | holiday and due-date lists are yearly data: update every January and April |
| `hindu-calendar-tithi-lite` | Hindu Calendar Tithi Lite | Browser | ✅ | holiday and due-date lists are yearly data: update every January and April |

## Daily life (India) (11)

| Slug | H1 | Runs | In catalog | Note |
|---|---|---|---|---|
| `fuel-cost-calculator` | Fuel Cost Calculator | Browser | new | electricity slabs and road tax differ by state and change: data file per state, 'last updated' shown |
| `fuel-efficiency-calculator-kmpl` | Fuel Efficiency Calculator KMPL | Browser | new | electricity slabs and road tax differ by state and change: data file per state, 'last updated' shown |
| `trip-cost-calculator` | Trip Cost Calculator | Browser | new | electricity slabs and road tax differ by state and change: data file per state, 'last updated' shown |
| `road-tax-calculator-by-state` | Road Tax Calculator by State | Browser | new | electricity slabs and road tax differ by state and change: data file per state, 'last updated' shown |
| `electricity-bill-calculator` | Electricity Bill Calculator | Browser | new | electricity slabs and road tax differ by state and change: data file per state, 'last updated' shown |
| `electricity-unit-calculator` | Electricity Unit Calculator | Browser | new | electricity slabs and road tax differ by state and change: data file per state, 'last updated' shown |
| `appliance-power-consumption-calculator` | Appliance Power Consumption Calculator | Browser | new | electricity slabs and road tax differ by state and change: data file per state, 'last updated' shown |
| `solar-panel-calculator-india` | Solar Panel Calculator India | Browser | new | electricity slabs and road tax differ by state and change: data file per state, 'last updated' shown |
| `water-tank-capacity-calculator` | Water Tank Capacity Calculator | Browser | new | electricity slabs and road tax differ by state and change: data file per state, 'last updated' shown |
| `wedding-budget-calculator` | Wedding Budget Calculator | Browser | new | electricity slabs and road tax differ by state and change: data file per state, 'last updated' shown |
| `festival-budget-planner` | Festival Budget Planner | Browser | new | electricity slabs and road tax differ by state and change: data file per state, 'last updated' shown |

## Health and food (India) (8)

| Slug | H1 | Runs | In catalog | Note |
|---|---|---|---|---|
| `bmi-calculator-indian-asian` | Bmi Calculator Indian Asian | Browser | new | general information only, with a clear 'not medical advice' notice |
| `indian-food-calorie-chart` | Indian Food Calorie Chart | Browser | new | general information only, with a clear 'not medical advice' notice |
| `protein-in-indian-foods` | Protein in Indian Foods | Browser | new | general information only, with a clear 'not medical advice' notice |
| `indian-diet-calorie-calculator` | Indian Diet Calorie Calculator | Browser | new | general information only, with a clear 'not medical advice' notice |
| `steps-to-calories` | Steps to Calories | Browser | new | general information only, with a clear 'not medical advice' notice |
| `blood-pressure-log` | Blood Pressure Log | Browser | new | general information only, with a clear 'not medical advice' notice |
| `water-intake-calculator` | Water Intake Calculator | Browser | ✅ | general information only, with a clear 'not medical advice' notice |
| `pregnancy-due-date-calculator` | Pregnancy Due Date Calculator | Browser | ✅ | general information only, with a clear 'not medical advice' notice |

## Agriculture (6)

| Slug | H1 | Runs | In catalog | Note |
|---|---|---|---|---|
| `crop-area-calculator` | Crop Area Calculator | Browser | new | use local state norms; show assumptions |
| `fertilizer-calculator-per-acre` | Fertilizer Calculator per Acre | Browser | new | use local state norms; show assumptions |
| `seed-rate-calculator` | Seed Rate Calculator | Browser | new | use local state norms; show assumptions |
| `irrigation-water-calculator` | Irrigation Water Calculator | Browser | new | use local state norms; show assumptions |
| `farm-profit-calculator` | Farm Profit Calculator | Browser | new | use local state norms; show assumptions |
| `land-to-bigha-quick-converter` | Land to Bigha Quick Converter | Browser | new | use local state norms; show assumptions |