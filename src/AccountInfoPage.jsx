import parse from "html-react-parser";
import about from "../public/about/index.html?raw";
import contact from "../public/contact/index.html?raw";
import { faqHtml } from "./faq-content.js";
import "./account-info.css";

const mainContent = html => html.match(/<main\b[^>]*>([\s\S]*?)<\/main>/i)?.[1] || "";
const pages = { about: mainContent(about), contact: mainContent(contact), faq: faqHtml() };
export default function AccountInfoPage({ page }) {
  return <section className="account-info-page">{page === "faq" && <h1>FAQ</h1>}{parse(pages[page] || "", {replace(node) {
    if (node.name !== 'a') return;
    const href = node.attribs?.href;
    const route = { '/about':'#account-about', '/contact':'#account-contact', '/#faq':'#account-faq', '/':'#search' }[href];
    if (route) node.attribs.href = route;
  }})}</section>;
}
