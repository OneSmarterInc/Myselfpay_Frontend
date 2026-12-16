// How MySelfPay builds its data, shown next to the numbers it explains.
// Text approved by Vikram (methodology one-pager, Dec 12) and the cut-off rule (Dec 14).
import "./data-notes.css";

function Note({ title, lead, children }) {
  return (
    <details className="data-note">
      <summary><span className="data-note-title">{title}</span><span className="data-note-lead">{lead}</span></summary>
      <div className="data-note-body">{children}<p className="data-note-page"><a href="/data-sources" target="_blank" rel="noopener">Open the full page: How we build our data</a></p></div>
    </details>
  );
}

const HOW_WE_WORK = "Scripts download, convert and check the data, and we review the results by hand. We use AI tools to help write those scripts, read the price files and check the prices for each state.";

export function HospitalPricesNote({ center = true }) {
  return (
    <Note title="How we build these numbers" lead="Prices that hospitals publish under the federal price transparency rule.">
      <p><strong>Where they come from.</strong> US hospitals publish their own prices under the CMS Hospital Price Transparency rule. Data from each hospital's price file is used for our analysis. A hospital's file also covers the centers that the hospital owns.</p>
      <p><strong>How we prepare them.</strong> We match each hospital to its CMS Certification Number by comparing the name and ZIP code in its file with the CMS hospital list, and we check uncertain matches by hand. We then convert every file to one compact format, keeping every row and every price exactly as the hospital published it. For each scan we show the cash price, the gross charge (the hospital's list price), and the lowest, median and highest insurer rate, with a link to the page we downloaded the file from.</p>
      {center
        ? <p><strong>Which prices show.</strong> The comparison shows hospital prices above your own price. When your price is under $100, or you have not listed one, it shows prices of $100 and above, since prices under $100 are almost always placeholders such as $0.01. The chart shows one scan: the one your price is for. We also leave out insurer rates above three times the hospital's own list price for the same code (or above three times its highest cash price when no list price is posted), since these are almost always filing errors such as inpatient or multi-unit rates. We leave any price above $15,000 out of the chart until we confirm it; the hospital's published figures stay in our data.</p>
        : <p><strong>Which prices show.</strong> We show hospital prices of $100 and above, since prices under $100 are almost always placeholders such as $0.01. We also leave out insurer rates above three times the hospital's own list price for the same code (or above three times its highest cash price when no list price is posted), since these are almost always filing errors such as inpatient or multi-unit rates. We leave any price above $15,000 out of the chart until we confirm it; the hospital's published figures stay in our data.</p>}
      <p><strong>Keep in mind.</strong> These are posted hospital prices, not personal quotes. A hospital figure may not include the radiologist's reading, and a patient's own cost depends on their plan.</p>
      <p>{HOW_WE_WORK}</p>
      <p className="data-note-sources">Sources: CMS Hospital Price Transparency (cms.gov) · Hospital Price Files Finder (hospitalpricingfiles.org) · CMS Hospital General Information (data.cms.gov)</p>
    </Note>
  );
}

export function ScanCountsNote({ children }) {
  return (
    <Note title="How we build these numbers" lead="2022 to 2024 are actual Medicare counts; 2025 and 2026 are estimates.">
      <p><strong>2022 to 2024: actual counts.</strong> We use the CMS Medicare Physician and Other Practitioners data from data.cms.gov. We keep 23 imaging codes across MRI, CT, ultrasound, X-ray, mammography and DEXA, for the 50 states and DC, and add up the scans in each ZIP code across hospitals, imaging centers, physician offices and mobile X-ray. When both the facility and the radiologist bill for the same scan, we count it once.</p>
      <p><strong>2025 and 2026: estimates.</strong> We project each ZIP code's 2024 count forward using two things: how Medicare enrollment in its county has changed since 2024, and how fast each type of scan grew nationally from 2022 to 2024 (held between 5% down and 8% up a year). Where a ZIP code has no Medicare claims, we estimate its scans from the number of residents aged 65 and over in Census data, using the typical 2024 rate of scans per resident in that age group.</p>
      <p><strong>Imaging centers.</strong> Our list of centers comes from the NPI Registry and the FDA mammography facility database (MQSA), with duplicates removed by name and address.</p>
      {children}
      <p>{HOW_WE_WORK}</p>
      <p className="data-note-sources">Sources: CMS Medicare Physician and Other Practitioners and Medicare Monthly Enrollment (data.cms.gov) · NPI Registry (npiregistry.cms.hhs.gov) · FDA MQSA facility database (fda.gov) · US Census American Community Survey (census.gov). The full formulas for the 2025 and 2026 estimates are available from partners@onesmarter.com.</p>
    </Note>
  );
}
