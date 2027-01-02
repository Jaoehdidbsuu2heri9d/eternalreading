CREATE TABLE public.todos (title text PRIMARY KEY);
ALTER TABLE public.todos ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.todos FROM PUBLIC, anon, authenticated;
GRANT SELECT ON TABLE public.todos TO anon, authenticated;
CREATE POLICY todos_read ON public.todos FOR SELECT TO anon, authenticated USING (true);
INSERT INTO public.todos (title) VALUES ('Eternal Reading conectada ao Supabase Pro');
