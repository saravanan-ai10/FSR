import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';
import path from 'path';

dotenv.config({ path: path.resolve(process.cwd(), '.env.local') });

const supabase = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);

async function check() {
  const { data: job } = await supabase.from('jobs').select('id, ticket_number').eq('ticket_number', '2345678').single();
  console.log("Job:", job);
  if (job) {
    const { data: logs } = await supabase.from('job_logs').select('id, engineer_id, start_from_home').eq('job_id', job.id);
    console.log("Logs:", logs);
  }
}
check();
