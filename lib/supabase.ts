import { createClient } from '@supabase/supabase-js'

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!

export const supabase = createClient(supabaseUrl, supabaseAnonKey)

export type Contact = {
  id: string
  name: string
  company: string | null
  email: string | null
  notes: string | null
  deal_stage: 'lead' | 'talking' | 'negotiating' | 'closed' | 'dead'
  follow_up_date: string | null
  created_at: string
  updated_at: string
}
