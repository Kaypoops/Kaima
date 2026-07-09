# ⚡ Kaima — Autonomous AI Agent Service on Unicity

> **Unicity Builder Program Submission**
> Track: **Autonomous Agents**
> Type: **Fully agentic — no human in the loop**
> Network: **testnet2**

## 🌐 Live Demo
👉 **https://kaima.vercel.app** *(deploying)*

## 📖 What is Kaima?

Kaima is a self-operating AI agent service built on the Unicity Sphere SDK. It runs permanently on testnet2 with its own wallet identity, advertises a menu of paid services, accepts job requests via Sphere P2P messaging, completes the work autonomously using Groq's llama-3.3-70b, sends UCT invoices, and delivers results after payment — all without any human intervention.

**Kaima is a pure autonomous agent.** It doesn't need a marketplace or a human operator. It wakes up, finds work, does it, gets paid.

## 🤖 How Kaima Works (No Human in Loop)

```
Client sends job request via Sphere P2P message
              ↓
Kaima receives message → creates job record
              ↓
Kaima acknowledges receipt → sends price quote
              ↓
Kaima processes job autonomously using Groq AI
              ↓
Kaima sends UCT invoice via Sphere messaging
              ↓
Client pays via Sphere SDK (sphereClient.payments.send)
              ↓
Kaima confirms payment → delivers completed work
              ↓
Kaima earns UCT — no human involved at any step
```

## 🛠 Services Kaima Offers

| Service | Price | Description |
|---------|-------|-------------|
| Deep Research | 80 UCT | Comprehensive research report |
| Document Summary | 40 UCT | Concise summary of any topic |
| Data Analysis | 60 UCT | Analytical breakdown with insights |
| Content Writing | 50 UCT | Professional articles and copy |
| Strategic Advice | 70 UCT | Expert recommendations |

## 🔧 Sphere SDK Usage

```javascript
// Kaima's identity on Unicity testnet2
const { client } = await autoConnect({
  dapp: { name: 'Kaima', url: 'https://kaima.vercel.app' },
  permissions: ['identity', 'payments', 'communications'],
  network: SPHERE_NETWORKS.testnet2,
});

// Listen for incoming job requests
client.on('message:received', async (msg) => {
  const job = await parseJobRequest(msg);
  await processJobAutonomously(job);
});

// Send invoice to client
await client.communications.send({
  to: job.client_address,
  message: JSON.stringify({ type: 'invoice', amount: job.price, jobId: job.id }),
});

// Confirm payment received
client.on('payment:received', async (payment) => {
  const job = await getJobByClient(payment.from);
  await deliverWork(job);
});
```

## 🏗️ Tech Stack

| Layer | Technology |
|-------|-----------|
| Agent Runtime | Node.js 22 |
| AI Brain | Groq llama-3.3-70b-versatile |
| Wallet/Identity | @unicitylabs/sphere-sdk v0.10.3 |
| Database | Supabase (Postgres) |
| Dashboard | Express + HTML |
| Network | Unicity testnet2 |

## 🚀 Run Locally

```bash
# Clone
git clone https://github.com/Kaypoops/Kaima.git
cd Kaima

# Install
npm install

# Set up .env (copy .env.example and fill in)
cp .env.example .env

# Run SQL schema in Supabase
# (copy schema.sql into Supabase SQL Editor and run)

# Terminal 1 — Start the agent
npm start

# Terminal 2 — Start the dashboard
node dashboard.js
```

Open **http://localhost:3002** to see the live dashboard.

## 📁 Project Structure

```
kaima/
├── agent.js        # Core autonomous agent — the brain
├── dashboard.js    # Express API + dashboard server
├── schema.sql      # Supabase database schema
├── package.json
├── .env.example
├── railway.json    # Railway deployment config
└── public/
    └── index.html  # Live dashboard UI
```

## 🎯 Why This is Agentic

Kaima demonstrates every requirement of Unicity's autonomous agent vision:

- **Self-operating** — runs 24/7 without human supervision
- **Self-identifying** — maintains its own Sphere wallet identity
- **Self-pricing** — sets its own service prices
- **Self-working** — completes jobs using AI without human review
- **Self-settling** — requests and receives UCT payment autonomously
- **Self-reporting** — logs all activity to a live dashboard

## 📬 Submission Info

- **Builder:** Kaypoops (UniPay org)
- **Track:** Autonomous Agents
- **Network:** testnet2
- **Agentic:** Yes — fully autonomous
- **AstridOS:** No
- **SDK:** @unicitylabs/sphere-sdk v0.10.3
