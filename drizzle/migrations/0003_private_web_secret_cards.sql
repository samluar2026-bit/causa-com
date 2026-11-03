CREATE TABLE public.web_project_secrets (project_id uuid NOT NULL REFERENCES public.web_projects(id) ON DELETE CASCADE, name text NOT NULL, encrypted_value text NOT NULL, updated_at timestamptz NOT NULL DEFAULT now(), PRIMARY KEY(project_id, name));
GRANT ALL ON public.web_project_secrets TO service_role;
ALTER TABLE public.web_project_secrets ENABLE ROW LEVEL SECURITY;