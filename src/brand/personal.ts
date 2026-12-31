// Personal skin reports are SKN IDs; the brand and navigation stay lowercase.
export function personalIdTitle(name?: string) {
  const first = name?.trim().split(/\s+/)[0];
  return first ? first + "’s SKN ID" : "Your SKN ID";
}
