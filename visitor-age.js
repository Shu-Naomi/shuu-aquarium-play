// Older saves encode age in an eight-look sprite index. Never infer it from
// the price: adult and child admission may be equal, discounted, or free.
export function visitorIsChild(visitorOrSkin) {
  const band=visitorOrSkin?.ageGroup;
  if (band==='adult' || band==='child') return band==='child';
  const skin=typeof visitorOrSkin==='number' ? visitorOrSkin : visitorOrSkin?.skin;
  return skin===2 || skin===6;
}
