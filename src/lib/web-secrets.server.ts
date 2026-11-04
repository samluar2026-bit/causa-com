export async function encryptSecret(value: string, masterKey: string) {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(masterKey));
  const key = await crypto.subtle.importKey('raw', digest, 'AES-GCM', false, ['encrypt']);
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const ciphertext = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, new TextEncoder().encode(value)));
  return JSON.stringify({ iv: Array.from(iv), ciphertext: Array.from(ciphertext) });
}

export async function containsStoredSecret(contents: string[], encryptedValues: string[], masterKey: string) {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(masterKey));
  const key = await crypto.subtle.importKey('raw', digest, 'AES-GCM', false, ['decrypt']);
  for (const stored of encryptedValues) {
    const parsed = JSON.parse(stored) as { iv: number[]; ciphertext: number[] };
    const plaintext = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: new Uint8Array(parsed.iv) }, key, new Uint8Array(parsed.ciphertext));
    const value = new TextDecoder().decode(plaintext);
    if (contents.some(content => content.includes(value))) return true;
  }
  return false;
}
