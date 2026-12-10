-- Extend the existing global event system with temporary brand identity and richer festival presets.
-- Existing events remain valid and automatically use the default Eternal identity.
ALTER TABLE public.site_event_themes
  ADD COLUMN IF NOT EXISTS brand_name text,
  ADD COLUMN IF NOT EXISTS brand_tagline text NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS announcement_text text NOT NULL DEFAULT '';

ALTER TABLE public.site_event_themes
  DROP CONSTRAINT IF EXISTS site_event_themes_brand_name_check,
  DROP CONSTRAINT IF EXISTS site_event_themes_brand_tagline_check,
  DROP CONSTRAINT IF EXISTS site_event_themes_announcement_text_check,
  DROP CONSTRAINT IF EXISTS site_event_themes_event_type_check,
  DROP CONSTRAINT IF EXISTS site_event_themes_decoration_check;

ALTER TABLE public.site_event_themes
  ADD CONSTRAINT site_event_themes_brand_name_check
    CHECK (brand_name IS NULL OR char_length(btrim(brand_name)) BETWEEN 2 AND 48),
  ADD CONSTRAINT site_event_themes_brand_tagline_check
    CHECK (char_length(brand_tagline) <= 120),
  ADD CONSTRAINT site_event_themes_announcement_text_check
    CHECK (char_length(announcement_text) <= 180),
  ADD CONSTRAINT site_event_themes_event_type_check
    CHECK (event_type IN (
      'halloween', 'christmas', 'easter', 'new_year', 'valentines',
      'eternal_birthday', 'carnival', 'sakura', 'summer', 'autumn',
      'winter_festival', 'black_friday', 'custom'
    )),
  ADD CONSTRAINT site_event_themes_decoration_check
    CHECK (decoration IN (
      'none', 'bats', 'snow', 'flowers', 'sparkles', 'hearts', 'confetti',
      'petals', 'embers', 'aurora', 'lanterns', 'stars', 'fireworks', 'ribbons'
    ));

COMMENT ON COLUMN public.site_event_themes.brand_name IS
  'Temporary global brand name displayed while this event is inside its public date window.';
COMMENT ON COLUMN public.site_event_themes.brand_tagline IS
  'Temporary campaign tagline displayed in the global brand and event banner.';
COMMENT ON COLUMN public.site_event_themes.announcement_text IS
  'Short global announcement displayed while the seasonal event is active.';
