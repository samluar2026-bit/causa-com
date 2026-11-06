// Consent comes from the visitor's words, never a model/tool argument.
export function authorizesWebsiteCreation(text: string) {
  const value = text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  if (/\b(no|nunca)\s+(?:quiero\s+)?(?:cre\w*|hag\w*|haz|gener\w*)/.test(value) || /\b(solo|solamente)\s+(?:explica\w*|un plan|el plan|ideas)|\b(?:antes de crear|primero.*(?:plan|pregunta))/.test(value)) return false;
  return /\b(?:cre\w*|haz\w*|hac\w*|gener\w*|arma\w*|constru\w*|desarroll\w*|quiero|necesito)\b[\s\S]*\b(?:web|webs|sitio|pagina|juego|app|aplicacion)\b/.test(value);
}