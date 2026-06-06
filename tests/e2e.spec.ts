import { test, expect } from '@playwright/test';
import { createClient } from '@supabase/supabase-js';
import fs from 'fs';
import path from 'path';

// Custom .env.local loader using native Node modules to avoid dotenv package dependency
try {
  const envPath = path.resolve(__dirname, '../.env.local');
  if (fs.existsSync(envPath)) {
    const envFile = fs.readFileSync(envPath, 'utf-8');
    envFile.split('\n').forEach(line => {
      const parts = line.split('=');
      if (parts.length >= 2) {
        const key = parts[0].trim();
        const val = parts.slice(1).join('=').trim().replace(/^['"]|['"]$/g, '');
        if (key && !process.env[key]) {
          process.env[key] = val;
        }
      }
    });
  }
} catch (e) {
  console.error('Failed to load .env.local', e);
}

const fetchWithRetry = async (url: string | URL | Request, options?: RequestInit): Promise<Response> => {
  let retries = 3;
  let delay = 1000;
  while (retries > 0) {
    try {
      const controller = new AbortController();
      const id = setTimeout(() => controller.abort(), 15000);
      const res = await fetch(url, { ...options, signal: controller.signal });
      clearTimeout(id);
      return res;
    } catch (err: any) {
      retries--;
      if (retries === 0) throw err;
      console.warn(`Supabase Test Client Fetch failed: ${err.message || err}. Retrying in ${delay}ms...`);
      await new Promise(r => setTimeout(r, delay));
      delay *= 2;
    }
  }
  throw new Error("Fetch failed after retries");
};

test.describe('E2E functional flows', () => {
  let supabase: any;

  test.beforeAll(async () => {
    supabase = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_ROLE_KEY!,
      {
        global: {
          fetch: fetchWithRetry,
        }
      }
    );
    
    // Reset passwords of test accounts using admin service role to ensure they can log in
    // Admin user: faya@rapidsystemz.com (7e5bda03-0a58-4e2d-9b99-59e788abb06e)
    // FE user: sara@rapidsystemz.com (b2b7d285-5e97-4c25-bd29-21e975292560)
    await supabase.auth.admin.updateUserById('7e5bda03-0a58-4e2d-9b99-59e788abb06e', { password: 'password123' });
    await supabase.auth.admin.updateUserById('b2b7d285-5e97-4c25-bd29-21e975292560', { password: 'password123' });
  });

  test('Admin creates a job, Engineer executes it, and Admin locks the ticket', async ({ browser }) => {
    // 1. Admin Login
    const adminContext = await browser.newContext();
    const adminPage = await adminContext.newPage();
    await adminPage.goto('/');
    
    await adminPage.fill('input[name="email"]', 'faya@rapidsystemz.com');
    await adminPage.fill('input[name="password"]', 'password123');
    await adminPage.click('button[type="submit"]');
    
    // Verify redirection to Admin Dashboard with increased timeout
    await expect(adminPage).toHaveURL(/.*\/admin/, { timeout: 15000 });

    // 2. Admin navigates to Jobs and creates a new allocation
    await adminPage.goto('/admin/jobs');
    await adminPage.click('button:has-text("Create New Job")');
    
    // Fill client info
    await adminPage.fill('input[name="clientName"]', 'Test Client Inc.');
    await adminPage.fill('input[name="clientAddress"]', '100 Test Blvd, Cyberjaya');
    await adminPage.fill('input[name="clientMapLink"]', 'https://maps.google.com/?q=Cyberjaya');
    await adminPage.fill('input[name="pocName"]', 'Jane Doe');
    await adminPage.fill('input[name="pocContact"]', 'jane@testclient.com');
    
    // Select contractor "self"
    await adminPage.selectOption('select[name="contractorId"]', 'self');
    
    // Set requested time to tomorrow
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    const dateString = tomorrow.toISOString().split('T')[0];
    await adminPage.fill('input[type="date"]', dateString);
    
    // Set description
    await adminPage.fill('textarea[name="description"]', 'E2E Testing allocation');

    // Allocate to test engineer: saravanan ravichandran (sara@rapidsystemz.com)
    await adminPage.selectOption('select[name="engineerIds"]', 'b2b7d285-5e97-4c25-bd29-21e975292560');
    
    // Submit form
    await adminPage.click('button:has-text("Allocate Job")');
    
    // Verify success alert
    await expect(adminPage.locator('text=Successfully created Job')).toBeVisible({ timeout: 15000 });
    
    // Extract ticket number
    const successText = await adminPage.locator('div:has-text("Successfully created Job")').first().innerText();
    const ticketNoMatch = successText.match(/Job\s+(\d+)/);
    const ticketNo = ticketNoMatch ? ticketNoMatch[1] : '';
    expect(ticketNo).not.toBe('');
    console.log(`Successfully allocated Job Ticket: ${ticketNo}`);

    // Query job UUID from database
    const { data: job } = await supabase
      .from('jobs')
      .select('id')
      .eq('ticket_number', ticketNo)
      .single();
    
    expect(job?.id).toBeDefined();
    const jobId = job.id;

    // 3. Engineer Login and Execution
    const feContext = await browser.newContext();
    const fePage = await feContext.newPage();
    await fePage.goto('/');
    
    await fePage.fill('input[name="email"]', 'sara@rapidsystemz.com');
    await fePage.fill('input[name="password"]', 'password123');
    await fePage.click('button[type="submit"]');
    
    // Verify redirection to Engineer dashboard with increased timeout
    await expect(fePage).toHaveURL(/.*\/engineer/, { timeout: 15000 });
    
    // Navigate to job details page
    await fePage.goto(`/engineer/jobs/${jobId}`);
    
    // Reached Site (dialog confirmation handling)
    fePage.once('dialog', async dialog => {
      expect(dialog.message()).toContain('reached the site');
      await dialog.accept();
    });
    await fePage.click('button:has-text("Reached Site")');
    await expect(fePage.locator('text=On-site')).toBeVisible({ timeout: 15000 });

    // Verify arrival time input has a rounded value
    const arrivalInput = fePage.locator('input[name="onsiteArrival"]');
    await expect(arrivalInput).not.toHaveValue('', { timeout: 15000 });

    // Leaving Site (dialog confirmation handling)
    fePage.once('dialog', async dialog => {
      expect(dialog.message()).toContain('leaving the site');
      await dialog.accept();
    });
    await fePage.click('button:has-text("Leaving Site")');
    await expect(fePage.locator('text=Off-site')).toBeVisible({ timeout: 15000 });

    // Verify departure time input has a rounded value
    const departInput = fePage.locator('input[name="onsiteDepart"]');
    await expect(departInput).not.toHaveValue('', { timeout: 15000 });

    // Click Edit Details if visible
    const editDetailsBtn = fePage.locator('button:has-text("Edit Details")');
    if (await editDetailsBtn.isVisible()) {
      await editDetailsBtn.click();
    }

    // Fill job log details
    await fePage.fill('textarea[name="summary"]', 'E2E Testing: Serviced and completed task.');
    
    // Add part replacement
    await fePage.click('button:has-text("Add Part")');
    await fePage.fill('input[placeholder="e.g. Hard Drive"]', 'Solid State Drive');
    await fePage.fill('input[placeholder="e.g. NEW-9JCCBZ1"]', 'SSD-TEST-990');
    await fePage.fill('input[placeholder="Leave blank if fresh install"]', 'HDD-FAULTY-880');

    // Complete ticket option
    await fePage.click('text=Work Completed (Close Ticket)');

    // Mock Customer Signature
    const canvas = fePage.locator('canvas');
    const box = await canvas.boundingBox();
    if (box) {
      await fePage.mouse.move(box.x + 20, box.y + 20);
      await fePage.mouse.down();
      await fePage.mouse.move(box.x + 100, box.y + 100);
      await fePage.mouse.up();
    }

    // Save details
    await fePage.click('button[type="submit"]:has-text("Save Details")');
    await expect(fePage.locator('text=Job updated and saved successfully!')).toBeVisible({ timeout: 15000 });

    // 4. Admin locks the job and checks reports
    await adminPage.goto(`/admin/jobs/${jobId}`);
    
    // Verify log details are visible to Admin
    await expect(adminPage.locator('text=Log by saravanan ravichandran').first()).toBeVisible();
    await expect(adminPage.locator('text=E2E Testing: Serviced and completed task.').first()).toBeVisible();
    await expect(adminPage.locator('text=Solid State Drive').first()).toBeVisible();
    await expect(adminPage.locator('text=SSD-TEST-990').first()).toBeVisible();

    // Click Lock & Complete Ticket
    await adminPage.click('button:has-text("Lock & Complete Ticket")');
    // Click Yes, Lock Ticket confirmation
    await adminPage.click('button:has-text("Yes, Lock Ticket")');
    await expect(adminPage.locator('text=Ticket is Locked').first()).toBeVisible({ timeout: 15000 });

    // Verify report buttons are active
    await expect(adminPage.locator('button:has-text("Generate Service Report")').first()).toBeVisible({ timeout: 15000 });
    await expect(adminPage.locator('button:has-text("Generate Invoice")').first()).toBeVisible({ timeout: 15000 });

    await adminContext.close();
    await feContext.close();
  });
});
