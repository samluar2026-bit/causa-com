CREATE TABLE public.web_projects (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), visitor_id uuid NOT NULL, thread_id uuid NOT NULL, title text NOT NULL, brief text NOT NULL, questions jsonb NOT NULL DEFAULT '[]', answers jsonb NOT NULL DEFAULT '{}', approved boolean NOT NULL DEFAULT false, files jsonb NOT NULL DEFAULT '{}', revision integer NOT NULL DEFAULT 0, repair_count integer NOT NULL DEFAULT 0, created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now(), CONSTRAINT max_questions CHECK (jsonb_array_length(questions) <= 10)
);
GRANT ALL ON public.web_projects TO service_role;
ALTER TABLE public.web_projects ENABLE ROW LEVEL SECURITY;
CREATE INDEX web_projects_visitor_idx ON public.web_projects(visitor_id, thread_id);
CREATE TABLE public.published_web_projects (
 id uuid PRIMARY KEY REFERENCES public.web_projects(id) ON DELETE CASCADE, slug text UNIQUE NOT NULL, title text NOT NULL, files jsonb NOT NULL, published_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.published_web_projects TO anon, authenticated;
GRANT ALL ON public.published_web_projects TO service_role;
ALTER TABLE public.published_web_projects ENABLE ROW LEVEL SECURITY;
CREATE POLICY public_web_projects_read ON public.published_web_projects FOR SELECT TO anon, authenticated USING (true);
CREATE TABLE public.web_project_reactions (
 project_id uuid NOT NULL REFERENCES public.published_web_projects(id) ON DELETE CASCADE, visitor_id uuid NOT NULL, liked boolean NOT NULL DEFAULT false, visited_at timestamptz NOT NULL DEFAULT now(), PRIMARY KEY(project_id, visitor_id)
);
GRANT ALL ON public.web_project_reactions TO service_role;
ALTER TABLE public.web_project_reactions ENABLE ROW LEVEL SECURITY;
CREATE TABLE public.visitor_memory_controls (
 visitor_id uuid PRIMARY KEY, forgotten_before timestamptz, excluded_ids uuid[] NOT NULL DEFAULT '{}'
);
GRANT ALL ON public.visitor_memory_controls TO service_role;
ALTER TABLE public.visitor_memory_controls ENABLE ROW LEVEL SECURITY;
CREATE FUNCTION public.public_web_project_counts() RETURNS TABLE(project_id uuid, visits bigint, likes bigint) LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$ SELECT r.project_id, count(*), count(*) FILTER (WHERE r.liked) FROM public.web_project_reactions r JOIN public.published_web_projects p ON p.id = r.project_id GROUP BY r.project_id $$;
REVOKE ALL ON FUNCTION public.public_web_project_counts() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.public_web_project_counts() TO anon, authenticated, service_role;