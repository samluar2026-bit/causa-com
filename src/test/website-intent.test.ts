import { describe, expect, it } from 'vitest';
import { authorizesWebsiteCreation } from '../lib/website-intent';
describe('direct website creation consent', () => {
  it('authorizes an explicit request without design details', () => {
    expect(authorizesWebsiteCreation('Quiero un sitio web')).toBe(true);
    expect(authorizesWebsiteCreation('Haz una página de un café')).toBe(true);
  });
  it('does not authorize informational questions', () => {
    expect(authorizesWebsiteCreation('¿Qué es un sitio web?')).toBe(false);
  });
  it('respects a request for a plan before creation', () => {
    expect(authorizesWebsiteCreation('Crea una web pero primero presenta el plan')).toBe(false);
  });
  it('does not authorize a negated creation request', () => {
    expect(authorizesWebsiteCreation('No crees una web todavía')).toBe(false);
  });
});