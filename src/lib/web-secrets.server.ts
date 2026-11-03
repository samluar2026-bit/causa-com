export async function encryptSecret(value: string, masterKey: string) {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(masterKey));
  const key = await crypto.subtle.importKey('raw', digest, 'AES-GCM', false, ['encrypt']);
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const ciphertext = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, new TextEncoder().encode(value)));
  return JSON.stringify({ iv: Array.from(iv), ciphertext: Array.from(ciphertext) });
}
