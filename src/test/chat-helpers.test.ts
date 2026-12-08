import { describe, expect, it } from 'vitest';
import { mentionsUpcomingTravel, translationDirection } from '../lib/chat-helpers';

describe('chat helpers', () => {
  it('supports formal and simple translation with a safe default', () => {
    expect(translationDirection('simple')).toBe('simple');
    expect(translationDirection('formal')).toBe('formal');
    expect(translationDirection('other')).toBe('formal');
  });
  it('activates packing advice for upcoming trips and packing requests', () => {
    expect(mentionsUpcomingTravel('Oye causa voy a Argentina')).toBe(true);
    expect(mentionsUpcomingTravel('Viajaré a Tarapoto')).toBe(true);
    expect(mentionsUpcomingTravel('Ayúdame a preparar mi maleta')).toBe(true);
    expect(mentionsUpcomingTravel('Explícame las fracciones')).toBe(false);
    expect(mentionsUpcomingTravel('No voy a viajar, cancelé mi viaje')).toBe(false);
  });
});