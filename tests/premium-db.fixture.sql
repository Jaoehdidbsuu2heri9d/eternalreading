-- Isolated pre-0052 contract fixture, without production credentials or provider calls.
CREATE ROLE anon;
CREATE ROLE authenticated;
CREATE ROLE service_role;
CREATE SCHEMA auth;
CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql STABLE AS $$ SELECT nullif(current_setting('request.jwt.claim.sub',true),'')::uuid $$;
CREATE TABLE auth.users(id uuid PRIMARY KEY);
CREATE TYPE public.app_role AS ENUM('admin','owner','moderator','scan','user');
CREATE TYPE public.plan_tier AS ENUM('free','eternal','eternal_sunshine');
CREATE TABLE public.profiles(id uuid PRIMARY KEY REFERENCES auth.users,level integer NOT NULL DEFAULT 1,plan public.plan_tier NOT NULL DEFAULT 'free');
CREATE TABLE public.cosmetics(id uuid PRIMARY KEY DEFAULT gen_random_uuid(),slug text UNIQUE,name text,description text,kind text,rarity text,preview text,
  animation text DEFAULT 'none',availability text DEFAULT 'unlockable',required_plan public.plan_tier DEFAULT 'free',keep_after_plan boolean DEFAULT false,effect jsonb DEFAULT '{}',sort integer DEFAULT 0,
  active boolean DEFAULT true,required_level integer DEFAULT 1,in_shop boolean DEFAULT false,stock integer,required_achievement_id uuid,starts_at timestamptz,ends_at timestamptz,after_event text DEFAULT 'keep');
CREATE TABLE public.user_cosmetics(user_id uuid REFERENCES auth.users,cosmetic_id uuid REFERENCES public.cosmetics,equipped boolean DEFAULT false,source text DEFAULT 'unlock',acquired_at timestamptz DEFAULT now(),PRIMARY KEY(user_id,cosmetic_id));
CREATE TABLE public.subscriptions(id uuid PRIMARY KEY DEFAULT gen_random_uuid(),user_id uuid REFERENCES auth.users,plan public.plan_tier,status text,provider text,external_id text,external_customer_id text,contract_price_cents integer,current_period_end timestamptz,ends_at timestamptz,cancel_at_period_end boolean DEFAULT false,created_at timestamptz DEFAULT now());
CREATE TABLE public.payments(id uuid PRIMARY KEY DEFAULT gen_random_uuid(),user_id uuid,subscription_id uuid REFERENCES public.subscriptions,provider text,external_id text,amount_cents integer,status text,due_date date,paid_at timestamptz);
CREATE TABLE public.payment_events(id uuid PRIMARY KEY DEFAULT gen_random_uuid(),provider text,event_id text,event_type text,payload jsonb,processed boolean,error text,created_at timestamptz DEFAULT now());
CREATE TABLE public.coin_wallets(user_id uuid PRIMARY KEY,balance integer DEFAULT 0,earned integer DEFAULT 0,spent integer DEFAULT 0,updated_at timestamptz DEFAULT now());
CREATE TABLE public.coin_transactions(id uuid PRIMARY KEY DEFAULT gen_random_uuid(),user_id uuid,amount integer,balance_after integer,source text,reason text,cosmetic_id uuid,actor_id uuid,ref text UNIQUE,created_at timestamptz DEFAULT now());
CREATE TABLE public.admin_logs(id uuid PRIMARY KEY DEFAULT gen_random_uuid(),actor_id uuid,target_user_id uuid,action text,details jsonb,created_at timestamptz DEFAULT now());
CREATE TABLE public.user_roles(user_id uuid,role public.app_role);
CREATE FUNCTION public.has_role(uid uuid,r public.app_role) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$ SELECT EXISTS(SELECT 1 FROM public.user_roles WHERE user_id=uid AND role=r) $$;
CREATE FUNCTION public.write_admin_log(p_action text,p_target uuid,p_details jsonb) RETURNS void LANGUAGE sql AS $$ INSERT INTO public.admin_logs(actor_id,action,target_user_id,details) VALUES(auth.uid(),p_action,p_target,p_details) $$;
CREATE TABLE public.user_achievements(user_id uuid NOT NULL REFERENCES auth.users(id),achievement_id uuid NOT NULL,PRIMARY KEY(user_id,achievement_id));
CREATE TABLE public.cosmetic_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  cosmetic_id uuid NOT NULL REFERENCES public.cosmetics(id) ON DELETE CASCADE,
  action text NOT NULL CHECK (action IN ('purchase','equip','unequip')),
  price integer,
  created_at timestamptz NOT NULL DEFAULT now()
);
-- cosmetic_available and equip_cosmetic are loaded verbatim from migration 0021
-- by the integration runner. Do not replace them with simplified test stubs.
GRANT USAGE ON SCHEMA public,auth TO authenticated,anon;
GRANT EXECUTE ON FUNCTION auth.uid(),public.has_role(uuid,public.app_role) TO authenticated,anon;
