// Κομμάτια των βιβλίων από το plugin scripts/data-chunks.mjs.
declare module 'virtual:menaion/*' {
  const days: Record<string, unknown>;
  export default days;
}
declare module 'virtual:dcs/*' {
  const days: Record<string, unknown>;
  export default days;
}
declare module 'virtual:feast-kai-nyn' {
  const texts: string[];
  export default texts;
}
declare module 'virtual:octoechos/*' {
  const data: unknown;
  export default data;
}
declare module 'virtual:lectionary/*' {
  const data: unknown;
  export default data;
}
