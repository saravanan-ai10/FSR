const { createClient } = require('@supabase/supabase-js');

const supabase = createClient(
  'https://qyqxkxffceyybktbpjjp.supabase.co',
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InF5cXhreGZmY2V5eWJrdGJwampwIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc3OTY4MTMxOSwiZXhwIjoyMDk1MjU3MzE5fQ.YjfO3_nQdLBMsRTt364NTk8-e8dlQqnLVHJQdSvbPC0'
);

async function fixRoles() {
  const { data, error } = await supabase
    .from('profiles')
    .update({ role: 'owner' })
    .eq('email', 'ali@rapidsystemz.com')
    .select();
    
  if (error) console.error('Error fixing owner:', error);
  else console.log('Fixed owner:', data);
}

fixRoles();
