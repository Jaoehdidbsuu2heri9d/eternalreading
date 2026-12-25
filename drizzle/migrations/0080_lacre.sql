-- Gate the existing RPCs by the configured opening date in São Paulo.
DO $migration$
DECLARE
 reader text:=pg_get_functiondef('public.ball_view(text,integer)'::regprocedure);
 writer text:=pg_get_functiondef('public.ball_action(text,text,jsonb)'::regprocedure);
 brief text:='IF section=''brief'' THEN';
 entry text:='IF op=''enter'' THEN';
BEGIN
 IF position(brief IN reader)=0 OR position(entry IN writer)=0
    OR position('''admin'',manager,''hunt'',' IN reader)=0 THEN
   RAISE EXCEPTION 'Confira a versão das funções do baile.';
 END IF;
 EXECUTE replace(replace(reader,brief,$gate$
 IF d<1 AND section IS DISTINCT FROM 'brief' AND NOT manager THEN
   RAISE EXCEPTION 'Aguarde a abertura do baile.';
 END IF;
 IF section='brief' THEN$gate$),'''admin'',manager,''hunt'',',$fields$
 'admin',manager,'serverTime',now(),'introduced',d>=1 AND EXISTS(
   SELECT FROM public.ball_guests WHERE uid=u AND introduced
 ),'hunt',$fields$);
 EXECUTE replace(writer,entry,$gate$
 IF d<1 OR (op='intro' AND d>6) THEN RAISE EXCEPTION 'Fora do período do baile.'; END IF;
 IF op='enter' THEN$gate$);
END $migration$;
--> statement-breakpoint
-- A preview before opening night must not skip the real invitation.
UPDATE public.ball_guests SET introduced=false
WHERE introduced AND (now() AT TIME ZONE 'America/Sao_Paulo')::date <
 (SELECT (spec->>'start')::date FROM public.ball_rules WHERE id='ball');
