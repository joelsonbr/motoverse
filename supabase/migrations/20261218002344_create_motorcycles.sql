
CREATE TABLE public.motorcycles (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    slug TEXT UNIQUE NOT NULL,
    brand TEXT NOT NULL,
    model TEXT NOT NULL,
    year INTEGER NOT NULL,
    category TEXT NOT NULL,
    price NUMERIC(12, 2),
    description TEXT DEFAULT '',
    featured BOOLEAN DEFAULT FALSE,

    engine JSONB NOT NULL,
    dimensions JSONB NOT NULL,
    brakes JSONB NOT NULL,
    suspension JSONB NOT NULL,
    tires JSONB NOT NULL,

    technologies JSONB DEFAULT '[]'::jsonb,
    colors JSONB DEFAULT '[]'::jsonb,
    images JSONB DEFAULT '[]'::jsonb,
    sources JSONB DEFAULT '[]'::jsonb,

    theme JSONB NOT NULL,

    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE public.motorcycles
ENABLE ROW LEVEL SECURITY;

GRANT SELECT ON public.motorcycles
TO anon, authenticated;

CREATE POLICY "Public can read motorcycles"
ON public.motorcycles
FOR SELECT
TO anon, authenticated
USING (true);
