
-- Enums
CREATE TYPE public.lead_source AS ENUM ('website','referral','cold_outreach','social','linkedin');
CREATE TYPE public.lead_status AS ENUM ('new','contacted','qualified','converted','lost');

-- Companies
CREATE TABLE public.companies (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  category text,
  city text,
  state text,
  is_active boolean NOT NULL DEFAULT true,
  color text NOT NULL DEFAULT '#4F46E5',
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.companies TO authenticated;
GRANT ALL ON public.companies TO service_role;
ALTER TABLE public.companies ENABLE ROW LEVEL SECURITY;
CREATE POLICY "auth read companies" ON public.companies FOR SELECT TO authenticated USING (true);
CREATE POLICY "auth write companies" ON public.companies FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "auth update companies" ON public.companies FOR UPDATE TO authenticated USING (true);
CREATE POLICY "auth delete companies" ON public.companies FOR DELETE TO authenticated USING (true);

-- Leads
CREATE TABLE public.leads (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  email text NOT NULL,
  phone text,
  company_id uuid REFERENCES public.companies(id) ON DELETE SET NULL,
  source public.lead_source NOT NULL DEFAULT 'website',
  status public.lead_status NOT NULL DEFAULT 'new',
  value numeric(10,2) NOT NULL DEFAULT 0,
  follow_up_date date,
  notes_count integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.leads TO authenticated;
GRANT ALL ON public.leads TO service_role;
ALTER TABLE public.leads ENABLE ROW LEVEL SECURITY;
CREATE POLICY "auth read leads" ON public.leads FOR SELECT TO authenticated USING (true);
CREATE POLICY "auth insert leads" ON public.leads FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "auth update leads" ON public.leads FOR UPDATE TO authenticated USING (true);
CREATE POLICY "auth delete leads" ON public.leads FOR DELETE TO authenticated USING (true);

-- Notes
CREATE TABLE public.notes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  lead_id uuid NOT NULL REFERENCES public.leads(id) ON DELETE CASCADE,
  content text NOT NULL,
  author_name text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.notes TO authenticated;
GRANT ALL ON public.notes TO service_role;
ALTER TABLE public.notes ENABLE ROW LEVEL SECURITY;
CREATE POLICY "auth read notes" ON public.notes FOR SELECT TO authenticated USING (true);
CREATE POLICY "auth insert notes" ON public.notes FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "auth update notes" ON public.notes FOR UPDATE TO authenticated USING (true);
CREATE POLICY "auth delete notes" ON public.notes FOR DELETE TO authenticated USING (true);

-- updated_at trigger
CREATE OR REPLACE FUNCTION public.touch_updated_at()
RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN NEW.updated_at = now(); RETURN NEW; END; $$;

CREATE TRIGGER leads_touch_updated BEFORE UPDATE ON public.leads
FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

-- Notes count sync
CREATE OR REPLACE FUNCTION public.sync_notes_count()
RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    UPDATE public.leads SET notes_count = notes_count + 1 WHERE id = NEW.lead_id;
  ELSIF TG_OP = 'DELETE' THEN
    UPDATE public.leads SET notes_count = GREATEST(notes_count - 1, 0) WHERE id = OLD.lead_id;
  END IF;
  RETURN NULL;
END; $$;

CREATE TRIGGER notes_count_sync
AFTER INSERT OR DELETE ON public.notes
FOR EACH ROW EXECUTE FUNCTION public.sync_notes_count();

-- Realtime
ALTER PUBLICATION supabase_realtime ADD TABLE public.leads;
ALTER PUBLICATION supabase_realtime ADD TABLE public.notes;
