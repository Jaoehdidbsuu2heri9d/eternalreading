-- Original anime/manhwa-inspired profile artwork, using the existing effect slot.
-- Additive catalog only: no repricing, grants, balances or billing changes.
-- Keep later administrative changes intact when a seed is retried.
INSERT INTO public.frame_categories (slug, name, sort, active) VALUES
  ('shinobi', 'Shinobi', 12, true),
  ('manhwa', 'Manhwa', 13, true)
ON CONFLICT (slug) DO NOTHING;

INSERT INTO public.cosmetics
  (slug, name, description, kind, rarity, preview, animation, required_level,
   required_plan, active, coin_price, availability, sort, in_shop, effect,
   frame_category, featured, after_event, keep_after_plan)
VALUES
  ('profile-effect-storm', 'Raio Shinobi',
   'Uma descarga azul atravessa o perfil, deixando ramificações elétricas e faíscas de energia.',
   'effect', 'legendary', 'linear-gradient(135deg,#2776d9,#51cfff,#c9f5ff)', 'drift',
   1, 'free', true, 2400, 'shop', 311, true,
   '{"style":"storm","intensity":0.95,"speed":1,"size":1}'::jsonb,
   'shinobi', true, 'keep', true),
  ('profile-effect-chakra', 'Espiral de Chakra',
   'Espirais de luz se concentram em uma esfera de chakra, cercada por correntes de vento azul.',
   'effect', 'legendary', 'linear-gradient(135deg,#3669ed,#53bfff,#a8f5ff)', 'drift',
   1, 'free', true, 2600, 'shop', 312, true,
   '{"style":"chakra","intensity":0.9,"speed":0.95,"size":1}'::jsonb,
   'shinobi', true, 'keep', true),
  ('profile-effect-kitsune', 'Manto da Raposa',
   'Nove caudas de fogo dourado despertam ao redor do perfil entre brasas e um selo de raposa.',
   'effect', 'mythic', 'linear-gradient(135deg,#ff742f,#ffbc50,#ffdba1)', 'drift',
   1, 'free', true, 3000, 'shop', 313, true,
   '{"style":"kitsune","intensity":0.9,"speed":0.85,"size":1}'::jsonb,
   'shinobi', true, 'keep', true),
  ('profile-effect-crimson', 'Olho Carmesim',
   'Um olho carmesim desperta com selos em rotação e arcos de energia rubra.',
   'effect', 'mythic', 'linear-gradient(135deg,#4d1428,#e6455f,#ff8a8f)', 'drift',
   1, 'free', true, 2800, 'shop', 314, true,
   '{"style":"crimson","intensity":0.9,"speed":0.8,"size":1}'::jsonb,
   'shinobi', true, 'keep', true),
  ('profile-effect-shadow-army', 'Exército das Sombras',
   'Guerreiros de sombra emergem com olhos violetas entre rastros de almas e névoa arcana.',
   'effect', 'mythic', 'linear-gradient(135deg,#2d163f,#8744ff,#b58aff)', 'drift',
   1, 'free', true, 3200, 'shop', 315, true,
   '{"style":"shadow-army","intensity":0.95,"speed":0.85,"size":1}'::jsonb,
   'manhwa', true, 'keep', true),
  ('profile-effect-monarch', 'Despertar do Monarca',
   'Uma coroa soberana ascende sobre cortes de adagas e descargas de energia violeta.',
   'effect', 'mythic', 'linear-gradient(135deg,#4b306e,#8b7cff,#b2e4ff)', 'drift',
   1, 'free', true, 3600, 'shop', 316, true,
   '{"style":"monarch","intensity":0.95,"speed":0.9,"size":1}'::jsonb,
   'manhwa', true, 'keep', true),
  ('profile-effect-dungeon', 'Portal da Masmorra',
   'Um portal profundo gira entre runas luminosas, fragmentos e correntes de energia.',
   'effect', 'legendary', 'linear-gradient(135deg,#172740,#428bff,#ad83ff)', 'drift',
   1, 'free', true, 2600, 'shop', 317, true,
   '{"style":"dungeon","intensity":0.9,"speed":0.85,"size":1}'::jsonb,
   'manhwa', true, 'keep', true),
  ('profile-effect-dragon', 'Alma do Dragão',
   'Um dragão de energia jade serpenteia pelas bordas, deixando um rastro de fogo espiritual.',
   'effect', 'mythic', 'linear-gradient(135deg,#15445e,#57ddb9,#9feef0)', 'drift',
   1, 'free', true, 3400, 'shop', 318, true,
   '{"style":"dragon","intensity":0.9,"speed":0.8,"size":1}'::jsonb,
   'manhwa', true, 'keep', true)
ON CONFLICT (slug) DO NOTHING;
