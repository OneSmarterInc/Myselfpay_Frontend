// Presentation only: keep directory names unchanged in storage and search.
const abbreviations = new Set(['MRI', 'CT', 'PET', 'DEXA', 'PC', 'LLC', 'PLLC', 'LLP', 'LP', 'PA', 'USA', 'US', 'VA', 'NYU', 'UCLA', 'UCSF', 'UPMC', 'IU', 'UC', 'UT', 'USD', 'FSH', 'MWA', 'CDC']);
const connectors = new Set(['OF', 'AND', 'THE', 'AT', 'IN', 'FOR', 'WITH', 'A', 'AN', 'TO']);

export function displayCenterName(value) {
  const name = String(value ?? '');
  // Preserve deliberate mixed-case branding and names already entered normally.
  if (name !== name.toLocaleUpperCase('en-US') || !/\p{L}/u.test(name)) return name;
  return name.replace(/[\p{L}\p{N}]+(?:['’][\p{L}\p{N}]+)*/gu, (word, offset) => {
    if (abbreviations.has(word)) return word;
    if (offset > 0 && connectors.has(word)) return word.toLocaleLowerCase('en-US');
    return word.charAt(0).toLocaleUpperCase('en-US') + word.slice(1).toLocaleLowerCase('en-US');
  });
}
