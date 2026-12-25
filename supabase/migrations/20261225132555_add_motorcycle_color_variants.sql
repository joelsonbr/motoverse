ALTER TABLE public.motorcycles
ADD COLUMN IF NOT EXISTS "colorVariants"
JSONB NOT NULL DEFAULT '[]'::jsonb;