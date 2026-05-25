const { createClient } = require('@supabase/supabase-js');

const supabase = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY);

async function main() {
  const { data, error } = await supabase.from('job_logs').select('*').limit(1);
  console.log("Job Logs Columns:", data ? Object.keys(data[0] || {}) : "No data", error);
  
  const { data: jobData, error: jobError } = await supabase.from('jobs').select('*').limit(1);
  console.log("Jobs Columns:", jobData ? Object.keys(jobData[0] || {}) : "No data", jobError);
}

main();
