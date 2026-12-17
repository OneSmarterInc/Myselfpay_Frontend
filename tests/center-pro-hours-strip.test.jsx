import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { HoursStrip } from "../src/center-pro/MyCenter.jsx";

describe("hours strip (walkthrough V5)", () => {
  it("shades open hours on a 6 AM to 10 PM scale and marks closed days", () => {
    const html = renderToStaticMarkup(<HoursStrip rows={[{ weekday: 0, opens: "08:00", closes: "17:00", closed: false }, { weekday: 6, closed: true }]} />);
    expect(html).toContain('aria-label="Mon: 8:00 AM – 5:00 PM"');
    expect(html).toContain("left:12.5%");
    expect(html).toContain('aria-label="Sun: Closed"');
    expect(html.match(/Closed<\/em>/g).length).toBe(6);
  });
});
