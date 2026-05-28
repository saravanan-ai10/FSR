import { createClient } from '@supabase/supabase-js';

const supabase = createClient('https://qyqxkxffceyybktbpjjp.supabase.co', 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InF5cXhreGZmY2V5eWJrdGJwampwIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc3OTY4MTMxOSwiZXhwIjoyMDk1MjU3MzE5fQ.YjfO3_nQdLBMsRTt364NTk8-e8dlQqnLVHJQdSvbPC0');

async function check() {
  const { data: job } = await supabase.from('jobs').select('id, ticket_number').eq('ticket_number', '2345678').single();
  console.log("Job ID:", job?.id);
  if (job) {
    const { data: logs } = await supabase.from('job_logs').select('id, engineer_id, start_from_home').eq('job_id', job.id);
    console.log("Logs for this job:");
    console.log(JSON.stringify(logs, null, 2));
  }
}
check();
