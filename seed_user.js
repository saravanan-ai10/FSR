const { createClient } = require('@supabase/supabase-js');

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !supabaseServiceKey) {
  console.error("Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY in .env.local");
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseServiceKey, {
  auth: {
    autoRefreshToken: false,
    persistSession: false
  }
});

async function seed() {
  console.log("Seeding Owner user...");
  const email = '91007415@datacenter.com';
  const password = 'Demo@123';

  // 1. Create or update the user via Admin API
  const { data: authData, error: authError } = await supabase.auth.admin.createUser({
    email: email,
    password: password,
    email_confirm: true,
  });

  if (authError) {
    // If user already exists, it might throw an error. We can try to update the password.
    console.log("Auth Error (User might exist):", authError.message);
    
    // Fetch user to update
    const { data: users, error: listError } = await supabase.auth.admin.listUsers();
    const existingUser = users?.users.find(u => u.email === email);
    
    if (existingUser) {
      console.log("User exists, updating password...");
      await supabase.auth.admin.updateUserById(existingUser.id, { password: password, email_confirm: true });
      
      // Upsert profile
      await upsertProfile(existingUser.id);
    } else {
      console.error("Failed to create or find user.");
    }
  } else if (authData.user) {
    console.log("User created successfully in auth!");
    await upsertProfile(authData.user.id);
  }
}

async function upsertProfile(userId) {
  console.log("Upserting profile for user:", userId);
  const { error } = await supabase
    .from('profiles')
    .upsert({
      id: userId,
      email: '91007415@datacenter.com',
      full_name: 'System Owner',
      role: 'owner'
    });

  if (error) {
    console.error("Error creating profile:", error.message);
  } else {
    console.log("Profile created successfully! You can now log in.");
  }
}

seed();
