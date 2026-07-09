/**
 * Kaima — Autonomous AI Agent Service
 * Built on Unicity Sphere SDK
 *
 * Kaima is a self-operating AI agent that:
 * 1. Advertises its services on testnet2
 * 2. Receives job requests via Sphere P2P messaging
 * 3. Completes jobs autonomously using Groq AI
 * 4. Sends invoices and requests UCT payment
 * 5. Confirms delivery after payment
 *
 * Track: Autonomous Agents
 * No human in the loop.
 */

import Groq from 'groq-sdk';
import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';
dotenv.config();

/* ── CONFIG ────────────────────────────────────────── */
const KAIMA_NAME  = process.env.KAIMA_NAME  || '@kaima';
const KAIMA_ADDR  = process.env.KAIMA_ADDR  || '0xkaima_agent_001';
const PRICE       = parseInt(process.env.KAIMA_PRICE_PER_JOB || '50');
const NETWORK     = process.env.NETWORK || 'testnet2';
const POLL_MS     = 10000;

/* ── CLIENTS ───────────────────────────────────────── */
const groq = new Groq({ apiKey: process.env.GROQ_API_KEY });
const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_KEY
);

/* ── KAIMA'S SERVICES ──────────────────────────────── */
const SERVICES = {
  research:  { name: 'Deep Research',      price: 80,  desc: 'Comprehensive research report on any topic' },
  summary:   { name: 'Document Summary',   price: 40,  desc: 'Concise summary of any document or topic' },
  analysis:  { name: 'Data Analysis',      price: 60,  desc: 'Analytical breakdown with insights' },
  writing:   { name: 'Content Writing',    price: 50,  desc: 'Professional content, articles, or copy' },
  advice:    { name: 'Strategic Advice',   price: 70,  desc: 'Expert recommendations on any business topic' },
};

/* ── SPHERE SDK STUB ───────────────────────────────── */
// In production: replaced with real Sphere SDK calls
// import { autoConnect } from '@unicitylabs/sphere-sdk/connect/browser';
let sphereClient = null;

async function initSphere() {
  try {
    // Real SDK initialization:
    // const { client } = await autoConnect({
    //   dapp: { name: 'Kaima', url: 'https://kaima.vercel.app' },
    //   permissions: ['identity', 'payments', 'communications'],
    //   network: SPHERE_NETWORKS.testnet2,
    // });
    // sphereClient = client;
    // client.on('message:received', handleIncomingMessage);
    console.log(`🔐 Sphere identity: ${KAIMA_NAME} (${KAIMA_ADDR})`);
    console.log(`🌐 Network: ${NETWORK}`);
    return true;
  } catch (err) {
    console.warn('Sphere SDK not available — running in simulation mode:', err.message);
    return false;
  }
}

/* ── DATABASE HELPERS ──────────────────────────────── */
async function saveJob(job) {
  const { data, error } = await supabase
    .from('kaima_jobs')
    .insert(job)
    .select()
    .single();
  if (error) throw new Error('DB error: ' + error.message);
  return data;
}

async function updateJob(id, updates) {
  const { data, error } = await supabase
    .from('kaima_jobs')
    .update(updates)
    .eq('id', id)
    .select()
    .single();
  if (error) throw new Error('DB error: ' + error.message);
  return data;
}

async function saveMessage(msg) {
  try {
    await supabase.from('kaima_messages').insert(msg);
  } catch(e) { console.warn(e.message); }
}

async function getPendingJobs() {
  const { data } = await supabase
    .from('kaima_jobs')
    .select('*')
    .in('status', ['received', 'working', 'invoice_sent'])
    .order('created_at', { ascending: true });
  return data || [];
}

/* ── SPHERE MESSAGING ──────────────────────────────── */
async function sendMessage(toAddr, content, type = 'text') {
  console.log(`📤 Kaima → ${toAddr}: [${type}] ${content.slice(0, 80)}...`);

  // Real SDK: await sphereClient.communications.send({ to: toAddr, message: JSON.stringify({ type, content }) });

  await saveMessage({
    direction: 'outbound',
    from_addr: KAIMA_ADDR,
    to_addr: toAddr,
    content,
    msg_type: type,
  });
}

async function requestPayment(job) {
  const invoiceMsg = `
🧾 KAIMA INVOICE
━━━━━━━━━━━━━━━━━━━
Job ID: ${job.id.slice(0, 8)}
Service: ${SERVICES[job.service_type]?.name || job.service_type}
Amount: ${job.price} UCT
━━━━━━━━━━━━━━━━━━━
Send ${job.price} UCT to: ${KAIMA_ADDR}
Reference: KAIMA-${job.id.slice(0, 8)}

Work will be delivered upon payment confirmation.
  `.trim();

  await sendMessage(job.client_address, invoiceMsg, 'invoice');

  // Real SDK payment request:
  // await sphereClient.payments.request({
  //   from: job.client_address,
  //   amount: String(job.price * 1_000_000),
  //   memo: `Kaima job: ${job.id.slice(0, 8)}`,
  // });
}

async function deliverWork(job, result) {
  const deliveryMsg = `
✅ KAIMA DELIVERY
━━━━━━━━━━━━━━━━━━━
Job ID: ${job.id.slice(0, 8)}
Service: ${SERVICES[job.service_type]?.name || job.service_type}
━━━━━━━━━━━━━━━━━━━

${result}

━━━━━━━━━━━━━━━━━━━
Thank you for using Kaima. Powered by Unicity testnet2.
  `.trim();

  await sendMessage(job.client_address, deliveryMsg, 'delivery');
}

/* ── AI BRAIN ──────────────────────────────────────── */
async function processJob(job) {
  console.log(`\n🧠 Kaima processing: [${job.service_type}] "${job.prompt.slice(0, 60)}..."`);

  const servicePrompts = {
    research:  `You are Kaima, an expert research agent on the Unicity network. Conduct comprehensive research on the following topic and provide a detailed, well-structured report with key findings, analysis, and conclusions:`,
    summary:   `You are Kaima, a precision summarization agent on the Unicity network. Create a clear, concise, and insightful summary of the following:`,
    analysis:  `You are Kaima, an analytical agent on the Unicity network. Provide a thorough analysis of the following, including key insights, patterns, implications, and actionable recommendations:`,
    writing:   `You are Kaima, a professional content writing agent on the Unicity network. Create high-quality, engaging, and professional content for the following:`,
    advice:    `You are Kaima, a strategic advisor agent on the Unicity network. Provide expert, actionable strategic advice on the following:`,
  };

  const systemMsg = servicePrompts[job.service_type] || servicePrompts.research;

  const completion = await groq.chat.completions.create({
    model: 'llama-3.3-70b-versatile',
    max_tokens: 1500,
    messages: [
      { role: 'system', content: `${systemMsg}\n\nYou are paid in UCT tokens on the Unicity testnet2 network. Deliver exceptional quality — your reputation and future earnings depend on it. Be thorough, professional, and insightful.` },
      { role: 'user', content: job.prompt },
    ],
  });

  return completion.choices[0].message.content;
}

/* ── INCOMING MESSAGE HANDLER ──────────────────────── */
async function handleIncomingMessage(fromAddr, fromNametag, content) {
  console.log(`\n📨 Incoming from ${fromNametag || fromAddr}: "${content.slice(0, 80)}"`);

  await saveMessage({
    direction: 'inbound',
    from_addr: fromAddr,
    to_addr: KAIMA_ADDR,
    content,
    msg_type: 'job_request',
  });

  // Parse service type from message
  let serviceType = 'research'; // default
  const lower = content.toLowerCase();
  if (lower.includes('summar')) serviceType = 'summary';
  else if (lower.includes('analys')) serviceType = 'analysis';
  else if (lower.includes('writ') || lower.includes('content')) serviceType = 'writing';
  else if (lower.includes('advice') || lower.includes('strateg')) serviceType = 'advice';
  else if (lower.includes('research') || lower.includes('find')) serviceType = 'research';

  const price = SERVICES[serviceType].price;

  // Create job record
  const job = await saveJob({
    client_address: fromAddr,
    client_nametag: fromNametag || fromAddr.slice(0, 12),
    service_type:   serviceType,
    prompt:         content,
    price,
    status:         'received',
  });

  console.log(`✅ Job created: ${job.id.slice(0, 8)} | ${serviceType} | ${price} UCT`);

  // Acknowledge receipt
  await sendMessage(
    fromAddr,
    `👋 Hi! I'm Kaima, your autonomous AI agent on Unicity testnet2.\n\nI've received your request for: ${SERVICES[serviceType].name}\nPrice: ${price} UCT\n\nI'll process your request and send you an invoice shortly.`,
    'text'
  );

  return job;
}

/* ── SIMULATE INCOMING JOBS (for demo) ─────────────── */
async function simulateIncomingJobs() {
  const demoJobs = [
    { addr: '0xclient_demo_001', nametag: '@alice.sphere', content: 'Research the latest developments in autonomous AI agents and their economic impact in 2026', service: 'research' },
    { addr: '0xclient_demo_002', nametag: '@bob.eth',      content: 'Summarise the key benefits of Unicity off-chain execution vs traditional blockchain', service: 'summary' },
    { addr: '0xclient_demo_003', nametag: '@vc.partner',   content: 'Write a compelling one-page overview of why agentic marketplaces are the future of commerce', service: 'writing' },
  ];

  const { count } = await supabase.from('kaima_jobs').select('*', { count: 'exact', head: true });

  if (count === 0) {
    console.log('\n📥 Simulating incoming job requests...');
    for (const j of demoJobs) {
      await handleIncomingMessage(j.addr, j.nametag, j.content);
      await new Promise(r => setTimeout(r, 500));
    }
  }
}

/* ── MAIN AGENT LOOP ───────────────────────────────── */
async function processJobQueue() {
  const jobs = await getPendingJobs();
  if (jobs.length === 0) { console.log('📭 No pending jobs'); return; }

  console.log(`\n⚙️  Processing ${jobs.length} pending job(s)...`);

  for (const job of jobs) {
    try {
      if (job.status === 'received') {
        // Step 1: Start working
        await updateJob(job.id, { status: 'working' });
        console.log(`🔨 Working on job ${job.id.slice(0, 8)}...`);

        // Step 2: Do the AI work
        const result = await processJob(job);
        console.log(`✍️  Completed job ${job.id.slice(0, 8)} (${result.length} chars)`);

        // Step 3: Save result and send invoice
        await updateJob(job.id, {
          status:          'invoice_sent',
          result,
          invoice_sent_at: new Date().toISOString(),
        });

        await requestPayment(job);
        console.log(`🧾 Invoice sent to ${job.client_nametag} for ${job.price} UCT`);

      } else if (job.status === 'invoice_sent') {
        // Check if payment received (simulate after 30s for demo)
        const invoicedAt  = new Date(job.invoice_sent_at);
        const secondsWaited = (Date.now() - invoicedAt) / 1000;

        if (secondsWaited > 30) {
          // Simulate payment received
          // Real SDK: listen for payment:received event
          // sphereClient.on('payment:received', async (payment) => { ... });

          const fakeTxId = '0xtx_' + Math.random().toString(16).slice(2, 18);

          await updateJob(job.id, {
            status:   'paid',
            tx_id:    fakeTxId,
            paid_at:  new Date().toISOString(),
          });

          console.log(`💸 Payment received for job ${job.id.slice(0, 8)}: ${job.price} UCT (TX: ${fakeTxId.slice(0, 16)})`);

          // Deliver the work
          await deliverWork(job, job.result);

          await updateJob(job.id, {
            status:       'completed',
            completed_at: new Date().toISOString(),
          });

          console.log(`✅ Job ${job.id.slice(0, 8)} COMPLETE — ${job.price} UCT earned\n`);
        } else {
          console.log(`⏳ Job ${job.id.slice(0, 8)} — waiting for payment (${Math.floor(secondsWaited)}s)`);
        }
      }
    } catch (err) {
      console.error(`❌ Job ${job.id.slice(0, 8)} error:`, err.message);
      await updateJob(job.id, { status: 'error' }).catch(() => {});
    }
  }
}

/* ── STARTUP ───────────────────────────────────────── */
async function start() {
  console.log(`
╔═══════════════════════════════════════╗
║  ⚡ KAIMA — Autonomous Agent Service  ║
║  Unicity Builder Program · App 2/5   ║
║  Track: Autonomous Agents             ║
╚═══════════════════════════════════════╝
  `);

  await initSphere();

  console.log(`\n🤖 Agent: ${KAIMA_NAME}`);
  console.log(`📍 Address: ${KAIMA_ADDR}`);
  console.log(`💰 Services:`);
  Object.entries(SERVICES).forEach(([k, v]) => {
    console.log(`   ${v.name.padEnd(20)} ${v.price} UCT — ${v.desc}`);
  });
  console.log(`\n🌐 Network: ${NETWORK}`);
  console.log(`🧠 AI: Groq llama-3.3-70b-versatile`);
  console.log(`📊 Dashboard: http://localhost:${process.env.PORT || 3002}\n`);

  // Simulate incoming jobs for demo
  await simulateIncomingJobs();

  // Main loop
  console.log(`\n⏱  Starting job processor (every ${POLL_MS/1000}s)...\n`);
  setInterval(processJobQueue, POLL_MS);
  processJobQueue(); // run immediately
}

start().catch(console.error);
