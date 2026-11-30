import parse from "html-react-parser";
import about from "../public/about/index.html?raw";
import contact from "../public/contact/index.html?raw";
import legal from "../public/privacy-terms/index.html?raw";
import { FAQ_GROUPS, faqHtml } from "./faq-content.js";
import "./account-info.css";

const mainContent = html => html.match(/<main\b[^>]*>([\s\S]*?)<\/main>/i)?.[1] || "";
function contactContent(html) {
  const inner=mainContent(html).replace(/^<section[^>]*>/,'').replace(/<\/section>$/,'');
  const [intro,...groups]=inner.split(/(?=<h2\b)/);
  return `<section class="panel account-contact-card"><div class="account-contact-intro">${intro}</div><div class="account-contact-grid">${groups.map(group=>`<section>${group}</section>`).join('')}</div></section>`;
}
const pages = { about: mainContent(about), contact: contactContent(contact), faq: faqHtml(), 'privacy-terms': mainContent(legal) };
export default function AccountInfoPage({ page }) {
  if(page==='faq') return <section className="account-info-page account-info-faq" aria-labelledby="accountFaqTitle"><h1 id="accountFaqTitle">Frequently asked questions</h1><div className="account-faq-groups">{FAQ_GROUPS.map(([group,questions],index)=><details className="faq-group" key={group} open={index===0}><summary>{group}</summary><div className="account-faq-questions">{questions.map(([question,answer])=><div className="account-faq-question" key={question}><h3>{question}</h3><p>{answer}</p></div>)}</div></details>)}</div></section>;

  return <section className={`account-info-page account-info-${page}`} onClick={event=>{
    const anchor=event.target.closest('a');
    const href=anchor?.getAttribute('href');
    if(page==='privacy-terms' && ['#privacy','#terms'].includes(href)) {
      event.preventDefault();event.currentTarget.querySelector(href)?.scrollIntoView({behavior:'smooth',block:'start'});
    }
  }}>{page === "faq" && <h1>FAQ</h1>}{parse(pages[page] || "", {replace(node) {
    if (node.name !== 'a') return;
    const href = node.attribs?.href;
    const route = { '/about':'#account-about', '/contact':'#account-contact', '/privacy-terms':'#account-privacy-terms', '/#faq':'#account-faq', '/':'#search' }[href];
    if (route) node.attribs.href = route;
  }})}</section>;
}
