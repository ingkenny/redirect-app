import type { Activation } from '../types/domain';
import { SELLER_BY_BRAND } from './crew-roster';
import { EVENT_ID, POI_IDS, activationId } from './ids';

const HOUR = 60 * 60 * 1000;

/** Fictional brands only. */
export function buildMockActivations(now: number): Activation[] {
  const a = (
    n: number, brand: string, title: string, description: string, poi_id: string,
    from: number, to: number, queue_level: Activation['queue_level'],
  ): Activation => ({
    id: activationId(n),
    event_id: EVENT_ID,
    brand,
    title,
    description,
    poi_id,
    starts_at: new Date(now + from).toISOString(),
    ends_at: new Date(now + to).toISOString(),
    queue_level,
    image_url: `https://picsum.photos/seed/echo-activation-${n}/800/500`,
    // The seller demo account runs both Fizzwave stands.
    seller_id: SELLER_BY_BRAND[brand] ?? null,
  });
  return [
    a(1, 'Glowza', 'Neon Lab', 'UV face paint and glow-in-the-dark tattoos.', POI_IDS.actGlowza, -4 * HOUR, 6 * HOUR, 'medium'),
    a(2, 'Saltline', 'Surf Simulator', 'Ride the wave machine. Best ride of the hour wins a board.', POI_IDS.actSaltline, -4 * HOUR, 6 * HOUR, 'high'),
    a(3, 'Fizzwave', 'Chill Bar', 'Free cold drinks and shade with a sea view.', POI_IDS.actFizz, -4 * HOUR, 8 * HOUR, 'low'),
    a(4, 'Wavecraft', 'Silent Disco', 'Three channels, one dancefloor. Headphones on.', POI_IDS.actWavecraft, 1 * HOUR, 5 * HOUR, 'low'),
    a(5, 'Glowza', 'Glow Parade', 'Grab a light stick and join the parade to the beach.', POI_IDS.actGlowza, 22 * HOUR, 23 * HOUR, 'low'),
    a(6, 'Fizzwave', 'Sunset Tasting', 'Taste the new flavours before anyone else.', POI_IDS.actFizz, 20 * HOUR, 22 * HOUR, 'low'),
  ];
}
