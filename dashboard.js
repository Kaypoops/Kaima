/**
 * Kaima Dashboard Server
 * Shows live job status, earnings, and agent activity
 */

import express from 'express';
import cors from 'cors';
import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';
dotenv.config();

const app  = express();
const PORT = process.env.PORT || 3002;

const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_KEY
);

app.use(cors());
app.use(express.json());
app.use(express.static('public'));

/* ── API ROUTES ─────────────────────────────────── */

// GET /api/status — agent status + stats
app.get('/api/status', async (req, res) => {
  const { data: jobs } = await supabase.from('kaima_jobs').select('*');
  const all = jobs || [];

  const earned = all
    .filter(j => j.status === 'completed')
    .reduce((a, j) => a + j.price, 0);

  res.json({
    agent:     process.env.KAIMA_NAME || '@kaima',
    address:   process.env.KAIMA_ADDR || '0xkaima_agent_001',
    network:   process.env.NETWORK || 'testnet2',
    sdk:       '@unicitylabs/sphere-sdk@0.10.3',
    status:    'active',
    uptime:    process.uptime(),
    stats: {
      total:     all.length,
      received:  all.filter(j => j.status === 'received').length,
      working:   all.filter(j => j.status === 'working').length,
      invoiced:  all.filter(j => j.status === 'invoice_sent').length,
      paid:      all.filter(j => j.status === 'paid').length,
      completed: all.filter(j => j.status === 'completed').length,
      earned_uct: earned,
    },
  });
});

// GET /api/jobs — all jobs
app.get('/api/jobs', async (req, res) => {
  const { data, error } = await supabase
    .from('kaima_jobs')
    .select('*, kaima_messages(*)')
    .order('created_at', { ascending: false })
    .limit(50);
  if (error) return res.status(500).json({ error: error.message });
  res.json(data);
});

// GET /api/jobs/:id — single job with messages
app.get('/api/jobs/:id', async (req, res) => {
  const { data, error } = await supabase
    .from('kaima_jobs')
    .select('*, kaima_messages(*)')
    .eq('id', req.params.id)
    .single();
  if (error) return res.status(404).json({ error: 'Job not found' });
  res.json(data);
});

// POST /api/jobs — submit a new job (for demo/testing)
app.post('/api/jobs', async (req, res) => {
  const { client_address, client_nametag, service_type, prompt } = req.body;
  if (!client_address || !prompt) {
    return res.status(400).json({ error: 'Missing client_address or prompt' });
  }

  const PRICES = { research:80, summary:40, analysis:60, writing:50, advice:70 };
  const price = PRICES[service_type] || 50;

  const { data, error } = await supabase
    .from('kaima_jobs')
    .insert({ client_address, client_nametag: client_nametag || client_address.slice(0,12), service_type: service_type || 'research', prompt, price, status: 'received' })
    .select()
    .single();

  if (error) return res.status(500).json({ error: error.message });
  res.status(201).json(data);
});

// GET /api/messages — recent messages
app.get('/api/messages', async (req, res) => {
  const { data, error } = await supabase
    .from('kaima_messages')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(30);
  if (error) return res.status(500).json({ error: error.message });
  res.json(data);
});

// GET /api/services — list what Kaima can do
app.get('/api/services', (req, res) => {
  res.json({
    agent: process.env.KAIMA_NAME || '@kaima',
    network: 'testnet2',
    services: {
      research: { name:'Deep Research',    price:80,  desc:'Comprehensive research report on any topic' },
      summary:  { name:'Document Summary', price:40,  desc:'Concise summary of any document or topic' },
      analysis: { name:'Data Analysis',    price:60,  desc:'Analytical breakdown with insights' },
      writing:  { name:'Content Writing',  price:50,  desc:'Professional content, articles, or copy' },
      advice:   { name:'Strategic Advice', price:70,  desc:'Expert recommendations on any topic' },
    },
    payment: 'UCT tokens via Sphere SDK on Unicity testnet2',
    sdk: '@unicitylabs/sphere-sdk@0.10.3',
  });
});

app.listen(PORT, () => {
  console.log(`📊 Kaima Dashboard: http://localhost:${PORT}`);
});
