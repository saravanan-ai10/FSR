import { createClient } from '@supabase/supabase-js';

const supabase = createClient('https://qyqxkxffceyybktbpjjp.supabase.co', 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InF5cXhreGZmY2V5eWJrdGJwampwIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc3OTY4MTMxOSwiZXhwIjoyMDk1MjU3MzE5fQ.YjfO3_nQdLBMsRTt364NTk8-e8dlQqnLVHJQdSvbPC0');

async function fix() {
  const { data: job } = await supabase.from('jobs').select('id, ticket_number, status').eq('ticket_number', '2345678').single();
  console.log("Job status:", job?.status);
  
  if (job) {
    // Delete the null ones
    const { error: delError } = await supabase
      .from('job_logs')
      .delete()
      .eq('job_id', job.id)
      .is('start_from_home', null);
      
    if (delError) console.error(delError);
    else console.log("Deleted null logs");
  }
}
fix();
