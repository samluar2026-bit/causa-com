export type TranslationDirection = 'formal' | 'simple';

export function translationDirection(value: unknown): TranslationDirection {
  return value === 'simple' ? 'simple' : 'formal';
}

export function mentionsUpcomingTravel(text: string): boolean {
  const normalized = text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  if (/\b(no voy a viajar|no viajare|cancele (?:mi |el )?viaje)\b/.test(normalized)) return false;
  return /\b(viajo|viajare|voy a viajar|vamos a viajar|me voy a|nos vamos a|mi viaje|para (?:mi |el )?viaje|(?:armar|preparar|hacer) (?:mi |la |una )?(?:maleta|mochila))\b/.test(normalized);
}

export function chatHelperInstructions(mode: string, direction: unknown, latestText: string): string {
  const translation = mode === 'translator'
    ? translationDirection(direction) === 'formal'
      ? 'Traductor caleta — Para jefe/profe: convierte el texto del usuario a español formal, educado y profesional, listo para copiar y enviar. Conserva hechos, intención y fechas; no inventes excusas ni compromisos. Si falta el texto, pídelo. En el texto final no uses jerga ni emojis salvo solicitud explícita. Explica modismos si lo pide.'
      : 'Traductor caleta — En sencillo: explica el texto formal o complejo en español claro y peruano natural, sin perder obligaciones, condiciones, cifras ni advertencias. Separa resumen y significado de expresiones cuando ayude. No sustituyas asesoría legal. Si falta el texto, pídelo.'
    : '';
  const travel = mode !== 'translator' && mentionsUpcomingTravel(latestText)
    ? 'Armador de mochilas y viajes: el usuario menciona un viaje. Ofrece proactivamente una lista de equipaje organizada con casillas Markdown, adaptada al destino, duración, fechas, clima y altitud. Pide los datos que falten antes de personalizar; no supongas su nacionalidad, aerolínea ni clima. Incluye ropa, documentos, adaptadores y botiquín básico sin prescribir. Para pronóstico, requisitos migratorios, vacunas, enchufes y restricciones aéreas actuales usa web_search y read_webpage con fuentes oficiales y enlaces; indica lo no confirmado. Advierte sobre líquidos en cabina (habitualmente envases de hasta 100 ml, con excepciones y variaciones que debes comprobar), powerbanks/baterías de repuesto en cabina y no en bodega sujetos a capacidad y aprobación, punzocortantes y restricciones aduaneras de alimentos/semillas. Nunca presentes una regla como universal sin verificar el aeropuerto, país y operador. No solicites números de pasaporte ni otros documentos privados.'
    : '';
  return [translation, travel].filter(Boolean).join('\n\n');
}