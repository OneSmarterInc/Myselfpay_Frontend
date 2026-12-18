// Walkthrough Dec 17 (H1 to H8, ST3): questions grouped under the menu names, in menu order.
// Staff see only the groups for the work they do.
export const HELP_GROUPS = [
  {
    title: "Requests",
    staff: true,
    items: [
      ["How do requests arrive?", "Each request arrives by secure email at the address we have on file for your center, or at your request inbox if you set one. The email links to the request, and every request also appears under Requests."],
      ["How do I respond to a request?", "Open the request, choose one of the patient's time windows or enter another time, or tell us you can't schedule this exam. The patient sees your answer on their request page."],
      ["How do I send a patient a magic link?", "On Requests, choose Send a magic link (or Magic link on Home). Pick the scan, enter the patient's email, mobile or both, and confirm the patient agreed to receive the link. Links the patient has not used yet are listed on Requests. When the patient chooses their preferred times, the request appears under Waiting for a time. Links expire after 7 days."],
      ["Can a patient ask us for a magic link?", "Yes. When a patient taps Request a time on your listing, they can ask for a magic link by email instead of signing in. The link comes from your center, the patient chooses the scan and preferred times, and the request appears under Requests. These links show as \"Asked for by the patient\" in Magic links sent."],
    ],
  },
  {
    title: "Working hours",
    staff: true,
    items: [
      ["How do I set our working hours?", "Open Working hours, set the opening and closing time for each day or mark it closed, and save. Patients can only pick times inside these hours. Existing appointments keep their times."],
      ["Who can see what I change?", "Every change is recorded in the Activity log with the name of the person who made it."],
    ],
  },
  {
    title: "Prices",
    items: [
      ["How do I update my prices?", "Open Prices and choose Edit or add prices. Enter the price for each scan and save. We review new prices before patients see them, usually within a day."],
      ["How are prices checked?", "Prices you send are reviewed before patients see them, usually within a day. Prices we found on public web pages are marked as unverified. A price too low to be a real exam price, such as an MRI under $150, is hidden and patients are asked to request a price. A price over $15,000 waits until your center confirms it."],
      ["What is the value of confirmed scans?", "Home adds up the scans you confirmed this month at your own prices: the price quoted on each request, or your current price for that scan. A confirmed request with no price is counted but not valued."],
    ],
  },
  {
    title: "Your listing",
    items: [
      ["How do patients find my listing?", "Patients search by ZIP code and scan. Your listing shows your price, distance, phone number and website. Patients who want to book send a request with the times that suit them, and it appears under Requests."],
      ["What do the listing numbers mean?", "Views count each time a patient opens your listing. Calls, website visits and directions count each tap on those buttons. We started counting on December 15, 2026."],
    ],
  },
  {
    title: "Your market",
    items: [
      ["How do I compare my prices with other centers?", "Open Your market and choose Price report. Pick one ZIP code, several ZIP codes, the state or the whole country, then download the report as a PDF. It shows medians and ranks only and never names another center. The hospital median uses Ohio hospitals within 50 miles of your center, for MRI and CT."],
      ["Where do the market numbers come from?", "Scan counts are Medicare counts for your ZIP code from CMS for 2022 to 2024, with estimates for 2025 and 2026. Population comes from the U.S. Census Bureau (data.census.gov). Employer names and sizes come from open and public sources. Hospital prices come from the files hospitals publish under the federal price transparency rule. Each page explains its numbers under How we build these numbers."],
    ],
  },
  {
    title: "My center",
    items: [
      ["How do I add staff?", "Open My center, then Team, and choose Add staff. Staff can respond to requests, send magic links, set working hours and see the Activity log for patient and scheduling work. Prices, your listing, your market and center details stay with owners."],
      ["What if the email on file is wrong?", "Write to partners@onesmarter.com and we verify by phone, then update the email on file."],
    ],
  },
  {
    title: "Your account",
    items: [
      ["What does MySelfPay cost my center?", "MySelfPay is free to centers during the pilot."],
      ["How do I pause or remove my listing?", "Write to partners@onesmarter.com from your center email and we pause or remove it."],
    ],
  },
];

export default function PortalHelp({ role }) {
  const groups = HELP_GROUPS.filter((group) => role === "owner" || group.staff);
  return (
    <section className="panel center-help portal-help">
      <h1>Help</h1>
      <nav className="help-jump" aria-label="Help topics">
        {groups.map((group) => <a key={group.title} href={"#help-" + slug(group.title)} onClick={(e) => { e.preventDefault(); document.getElementById("help-" + slug(group.title))?.scrollIntoView({ behavior: "smooth" }); }}>{group.title}</a>)}
      </nav>
      {groups.map((group) => (
        <section key={group.title} id={"help-" + slug(group.title)} className="help-group" aria-labelledby={"help-h-" + slug(group.title)}>
          <h2 id={"help-h-" + slug(group.title)}>{group.title}</h2>
          {group.items.map(([question, answer]) => (
            <div key={question} className="help-item">
              <h3>{question}</h3>
              <p>{answer}</p>
            </div>
          ))}
        </section>
      ))}
      <p className="help-contact">Still stuck? <a href="/contact">Contact MySelfPay</a></p>
    </section>
  );
}

const slug = (text) => text.toLowerCase().replace(/[^a-z]+/g, "-");
