-- Event bonuses share the existing private inventory and open_loot_crate RPC.
-- They cannot enter the random reading pool or be sold, even via the admin RPC.
ALTER TABLE public.loot_crate_types
  ADD COLUMN event_kind text UNIQUE,
  ADD CONSTRAINT loot_event_only CHECK (event_kind IS NULL OR
    (drop_weight = 0 AND NOT in_shop AND coin_price IS NULL));
--> statement-breakpoint
-- Preserve the 0043 rules for ordinary grants. Event identifiers are receipts:
-- archiving/deleting a theme must never remove previously earned inventory.
ALTER TABLE public.user_loot_crates
  ADD COLUMN source_event_id uuid,
  ADD COLUMN event_step smallint,
  DROP CONSTRAINT user_loot_crates_source_check,
  DROP CONSTRAINT user_loot_crates_check,
  ADD CONSTRAINT user_loot_crates_source_check CHECK (
    (source = 'event' AND source_event_id IS NOT NULL AND event_step IS NOT NULL
      AND event_step IN (1,5,10) AND source_chapter_id IS NULL AND purchase_request_id IS NULL)
    OR (source_event_id IS NULL AND event_step IS NULL AND (
      (source = 'reading' AND purchase_request_id IS NULL)
      OR (source = 'shop' AND source_chapter_id IS NULL AND purchase_request_id IS NOT NULL)
      OR (source = 'admin' AND source_chapter_id IS NULL AND purchase_request_id IS NULL)
    ))
  );
--> statement-breakpoint
CREATE UNIQUE INDEX user_loot_event_milestone ON public.user_loot_crates(user_id, source_event_id, event_step)
  WHERE source_event_id IS NOT NULL;
--> statement-breakpoint
CREATE SCHEMA event_loot;
--> statement-breakpoint
REVOKE ALL ON SCHEMA event_loot FROM PUBLIC, anon, authenticated;
--> statement-breakpoint
GRANT USAGE ON SCHEMA event_loot TO authenticated;
--> statement-breakpoint
CREATE TABLE event_loot.progress (
  event_id uuid REFERENCES public.site_event_themes(id) ON DELETE CASCADE,
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE,
  chapters smallint NOT NULL CHECK (chapters BETWEEN 1 AND 10),
  last_chapter uuid NOT NULL,
  PRIMARY KEY (user_id, event_id)
);
--> statement-breakpoint
CREATE INDEX event_loot_progress_event_idx ON event_loot.progress(event_id);
--> statement-breakpoint
ALTER TABLE event_loot.progress ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
REVOKE ALL ON event_loot.progress FROM PUBLIC, anon, authenticated;
--> statement-breakpoint
-- Three original cosmetics per theme. Actual odds and duplicate compensation
-- remain driven by the existing live reward weights and loot settings.
WITH themes(rank, kind, slug, title, banner, border_name, frame, dark, jewel, light, aura) AS (VALUES
  (1,'christmas','natal','Baú da Noite Feliz','Céu de Dezembro','Geada Festiva','Coroa de Noel','#102959','#70e8ff','#ffdf92','ice'),
  (2,'halloween','halloween','Baú da Meia-Noite','Lua das Bruxas','Fogo-Fátuo','Máscara da Abóbora','#30113c','#ff8134','#ffcd85','fire'),
  (3,'easter','pascoa','Baú do Jardim Secreto','Manhã de Páscoa','Doce Encanto','Orelhas de Veludo','#513575','#f7acd9','#ccfff2','magic'),
  (4,'new_year','ano-novo','Baú da Virada','Céu da Virada','Faísca Dourada','Diadema das Doze','#151b48','#ffcb57','#fff2cc','lightning'),
  (5,'valentines','namorados','Baú dos Enamorados','Cartas ao Luar','Elo Carmim','Rosas de Afrodite','#620c37','#ff5885','#ffccd3','aura'),
  (6,'eternal_birthday','eternal','Baú de Aniversário','Noite da Fundação','Chama Eterna','Coroa dos Pioneiros','#341578','#b68bff','#ffeeba','galaxy'),
  (7,'carnival','carnaval','Baú do Carnaval','Desfile de Luzes','Brilho do Bloco','Máscara de Ouro','#351755','#12e7ca','#ffe474','neon'),
  (8,'sakura','sakura-spring','Baú das Cerejeiras','Jardim de Abril','Brisa de Sakura','Flor de Kyoto','#4a1c4e','#ff98cd','#fff0f7','orbit'),
  (9,'summer','verao','Baú da Maré Azul','Enseada Solar','Onda de Cristal','Concha do Sol','#023e61','#3ce3f1','#fff69d','aura'),
  (10,'autumn','outono','Baú da Colheita','Vale das Folhas','Vento de Cobre','Coroa de Carvalho','#4c1829','#f19245','#ffe1a3','fire'),
  (11,'winter_festival','gelo','Baú do Solstício','Montanhas de Gelo','Vento Glacial','Cristais do Norte','#142d63','#7fbcff','#e7ffff','ice'),
  (12,'black_friday','sombra','Baú de Obsidiana','Horizonte Negro','Pulso de Ônix','Coroa da Sombra','#160c29','#b985ff','#ffd978','dark'),
  (13,'custom','runas','Baú do Festival','Portal da Festa','Pulso do Festival','Selo do Festival','#291750','#9183ff','#a6f3ff','magic')
), crates AS (
  INSERT INTO public.loot_crate_types(slug,name,description,rarity,active,sort_order,event_kind)
  SELECT 'evento-' || t.slug, t.title, 'Edição de evento. Abra quando quiser para descobrir seu prêmio.',
         'legendary', true, 100+t.rank, t.kind
  FROM themes t RETURNING id,event_kind
), catalog AS (
  SELECT t.kind AS event_kind, 'reliquia-' || t.slug || '-' || p.slot AS slug, p.*,
         800 + 3*t.rank + p.pos AS sort
  FROM themes t CROSS JOIN LATERAL (VALUES
    (1,'banner',t.banner,'epic','shimmer',50,
      'radial-gradient(circle at 72% 40%,'||t.light||' 5%,transparent 6%),radial-gradient(ellipse at 72% 46%,'||t.jewel||',transparent 49%),linear-gradient(164deg,'||t.dark||' 44%,'||t.jewel||' 65%,'||t.dark||' 66%)', '{}'::jsonb),
    (2,'border',t.border_name,'legendary','pulse',30,
      'linear-gradient(130deg,'||t.dark||','||t.jewel||','||t.light||')', jsonb_build_object('style',t.aura,'intensity',0.95)),
    (3,'frame',t.frame,'mythic','glow',20,
      'linear-gradient(145deg,'||t.dark||','||t.light||','||t.jewel||')', jsonb_build_object('style','orbit','speed',0.8))
  ) AS p(pos,slot,name,rarity,animation,weight,preview,effect)
), items AS (
  INSERT INTO public.cosmetics(slug,name,description,kind,rarity,preview,animation,effect,availability,
    active,in_shop,required_plan,required_level,keep_after_plan,after_event,sort,frame_category)
  SELECT c.slug,c.name,'Relíquia permanente de baú de evento.',c.slot,c.rarity,c.preview,c.animation,c.effect,
    'event',true,false,'free',1,true,'keep',c.sort,CASE WHEN c.slot='frame' THEN 'eventos' END
  FROM catalog c RETURNING id,slug
)
INSERT INTO public.loot_crate_rewards(crate_type_id,reward_type,cosmetic_id,weight)
SELECT b.id,'cosmetic',i.id,c.weight FROM catalog c JOIN crates b USING (event_kind) JOIN items i USING (slug);
--> statement-breakpoint
-- Select the visible campaign first. A paused or empty crate must not cause
-- a lower-priority campaign to grant rewards in the background.
CREATE FUNCTION event_loot.campaign()
RETURNS TABLE(event_id uuid, crate_id uuid, ends_at timestamptz)
LANGUAGE sql STABLE SECURITY INVOKER SET search_path = '' AS $$
  SELECT e.id, t.id, e.ends_at FROM (
    SELECT id,event_type,ends_at FROM public.site_event_themes
    WHERE status IN ('active','scheduled')
      AND (starts_at IS NULL OR starts_at <= statement_timestamp())
      AND (ends_at IS NULL OR ends_at > statement_timestamp())
    ORDER BY priority DESC, id LIMIT 1
  ) e
  JOIN public.loot_crate_types t ON t.event_kind=e.event_type AND t.active
  WHERE EXISTS (SELECT 1 FROM public.loot_settings cfg WHERE cfg.id=1 AND cfg.enabled)
    AND EXISTS (
      SELECT 1 FROM public.loot_crate_rewards r
      LEFT JOIN public.cosmetics c ON c.id=r.cosmetic_id
      WHERE r.crate_type_id=t.id AND r.active AND (r.reward_type='coins' OR c.active)
    );
$$;
--> statement-breakpoint
REVOKE ALL ON FUNCTION event_loot.campaign() FROM PUBLIC, anon, authenticated;
--> statement-breakpoint
-- Only a new validated (user_id,chapter_id) reaches this trigger. Atomic UPSERT
-- serializes simultaneous completions, and a replay cannot create another receipt.
CREATE FUNCTION event_loot.on_first_read() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE campaign record; milestone smallint;
BEGIN
  IF NEW.user_id IS DISTINCT FROM auth.uid() THEN RETURN NEW; END IF;
  SELECT * INTO campaign FROM event_loot.campaign();
  IF NOT FOUND THEN RETURN NEW; END IF;

  INSERT INTO event_loot.progress AS p(user_id,event_id,chapters,last_chapter)
    VALUES (NEW.user_id,campaign.event_id,1,NEW.chapter_id)
    ON CONFLICT (user_id,event_id) DO UPDATE
      SET chapters=p.chapters+1, last_chapter=EXCLUDED.last_chapter
      WHERE p.chapters < 10
    RETURNING chapters INTO milestone;
  IF milestone IN (1,5,10) THEN
    INSERT INTO public.user_loot_crates(user_id,crate_type_id,source,source_event_id,event_step)
      VALUES (NEW.user_id,campaign.crate_id,'event',campaign.event_id,milestone)
      ON CONFLICT (user_id, source_event_id, event_step) WHERE source_event_id IS NOT NULL DO NOTHING;
  END IF;
  RETURN NEW;
END $$;
--> statement-breakpoint
REVOKE ALL ON FUNCTION event_loot.on_first_read() FROM PUBLIC, anon, authenticated;
--> statement-breakpoint
CREATE TRIGGER event_chest_first_read AFTER INSERT ON public.chapter_reads
  FOR EACH ROW EXECUTE FUNCTION event_loot.on_first_read();
--> statement-breakpoint
CREATE FUNCTION event_loot.snapshot() RETURNS jsonb
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = '' AS $$
DECLARE uid uuid := auth.uid();
BEGIN
  IF uid IS NULL THEN RAISE EXCEPTION 'login_required'; END IF;
  RETURN (
    SELECT jsonb_build_object('eventId',c.event_id,'crateId',c.crate_id,'endsAt',c.ends_at,
      'chapters',coalesce(p.chapters,0),'lastChapter',p.last_chapter,'steps',ARRAY[1,5,10])
    FROM event_loot.campaign() c
    LEFT JOIN event_loot.progress p ON p.event_id=c.event_id AND p.user_id=uid
  );
END $$;
--> statement-breakpoint
REVOKE ALL ON FUNCTION event_loot.snapshot() FROM PUBLIC, anon, authenticated;
--> statement-breakpoint
GRANT EXECUTE ON FUNCTION event_loot.snapshot() TO authenticated;
--> statement-breakpoint
CREATE FUNCTION public.get_event_chest() RETURNS jsonb
LANGUAGE sql STABLE SECURITY INVOKER SET search_path = '' AS $$
  SELECT event_loot.snapshot();
$$;
--> statement-breakpoint
REVOKE ALL ON FUNCTION public.get_event_chest() FROM PUBLIC, anon, authenticated;
--> statement-breakpoint
GRANT EXECUTE ON FUNCTION public.get_event_chest() TO authenticated;
