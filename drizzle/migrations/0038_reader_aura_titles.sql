-- Refresh the existing 12 reader progression titles with an aura / fantasy power theme.
-- Keep level thresholds and rarity tiers unchanged so existing progression is preserved.
UPDATE public.reader_titles
SET
  name = CASE level_min
    WHEN 1 THEN 'Recruta Desperto'
    WHEN 5 THEN 'Aprendiz de Aura'
    WHEN 10 THEN 'Caçador em Ascensão'
    WHEN 20 THEN 'Caçador de Elite'
    WHEN 30 THEN 'Desperto de Classe Alta'
    WHEN 40 THEN 'Portador da Aura'
    WHEN 50 THEN 'Soberano de Batalha'
    WHEN 60 THEN 'Mestre das Sombras'
    WHEN 70 THEN 'Guardião do Abismo'
    WHEN 80 THEN 'Monarca Ascendente'
    WHEN 90 THEN 'Monarca Supremo'
    WHEN 100 THEN 'Entidade Primordial'
    ELSE name
  END,
  description = CASE level_min
    WHEN 1 THEN 'Sua energia acaba de despertar. Este é o primeiro passo de uma jornada rumo a poderes extraordinários.'
    WHEN 5 THEN 'Você começa a sentir e controlar sua aura, descobrindo o potencial que existe dentro de si.'
    WHEN 10 THEN 'Seu poder já chama atenção. Você está pronto para enfrentar desafios cada vez maiores.'
    WHEN 20 THEN 'Sua presença se destaca entre os caçadores. Sua evolução já não passa despercebida.'
    WHEN 30 THEN 'Você ultrapassou os limites de um desperto comum e domina uma força digna de respeito.'
    WHEN 40 THEN 'Sua aura possui identidade própria e sua presença altera o equilíbrio de qualquer batalha.'
    WHEN 50 THEN 'Uma força soberana. Poucos conseguem acompanhar seu domínio e sua determinação.'
    WHEN 60 THEN 'Você domina técnicas raras e se move nas sombras como alguém que conhece seus próprios limites — e sabe superá-los.'
    WHEN 70 THEN 'Um guardião de poder extraordinário, capaz de resistir às provações que derrubariam outros despertos.'
    WHEN 80 THEN 'Seu poder alcançou escala de monarca. Sua aura é reconhecida mesmo antes de sua chegada.'
    WHEN 90 THEN 'Você está entre os maiores. Sua autoridade e domínio fazem jus ao título de Monarca Supremo.'
    WHEN 100 THEN 'O ápice da progressão. Uma existência lendária cuja aura transcende todos os níveis conhecidos.'
    ELSE description
  END
WHERE level_min IN (1, 5, 10, 20, 30, 40, 50, 60, 70, 80, 90, 100);
