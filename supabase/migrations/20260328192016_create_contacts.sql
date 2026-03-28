CREATE TABLE IF NOT EXISTS contacts (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL,
  company TEXT,
  email TEXT,
  notes TEXT,
  deal_stage TEXT DEFAULT 'lead' CHECK (deal_stage IN ('lead', 'talking', 'negotiating', 'closed', 'dead')),
  follow_up_date DATE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE contacts ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow all for anon" ON contacts FOR ALL USING (true) WITH CHECK (true);
