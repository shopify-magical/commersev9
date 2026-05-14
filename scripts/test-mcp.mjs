/**
 * Test script for AGX9 MCP Tools & Agent Pipeline
 * Run: node scripts/test-mcp.mjs
 */

// Test 1: Worker Health Check
console.log('\n🧪 Test 1: Worker Health Check')
try {
  const health = await fetch('http://localhost:8787/asi/health')
  const data = await health.json()
  console.log(`   Status: ${data.status} ✅`)
  console.log(`   Region: ${data.region}`)
  console.log(`   ASEAN: ${data.asean}`)
  console.log(`   Uptime: ${data.uptime}`)
} catch (e) {
  console.log(`   ❌ ${e.message}`)
}

// Test 2: Agent Pipeline via Orchestrate
console.log('\n🧪 Test 2: Full Agent Pipeline')
try {
  const res = await fetch('http://localhost:8787/asi/orchestrate', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      task: 'Find Thai handicraft products under 500 THB for export to Vietnam',
      context: { marketplace: 'ASEAN', tenantId: 'test-tenant' }
    }),
  })
  const data = await res.json()
  if (data.success) {
    console.log(`   Success: ✅`)
    console.log(`   Plan: ${(data.trace?.plan || '').slice(0, 100)}...`)
    console.log(`   Output: ${(data.output || '').slice(0, 100)}...`)
    console.log(`   Evaluation: score=${data.evaluation?.score}`)
    console.log(`   Latency: ${data.latency_ms}ms`)
  } else {
    console.log(`   Error: ${data.error}`)
  }
} catch (e) {
  console.log(`   ❌ ${e.message}`)
}

// Test 3: Memory Write
console.log('\n🧪 Test 3: Agent Memory Store')
try {
  const res = await fetch('http://localhost:8787/asi/memory', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      content: 'Test memory entry from MCP integration test',
      tags: ['mcp', 'test', 'handicrafts'],
      tenant: 'test-tenant'
    }),
  })
  const data = await res.json()
  if (data.success) {
    console.log(`   Stored: ✅ ID=${data.id} tenant=${data.metadata.tenant}`)
  } else {
    console.log(`   ⚠️ ${data.error || 'Memory lattice not configured in dev'}`)
  }
} catch (e) {
  console.log(`   ❌ ${e.message}`)
}

// Test 4: Memory Search
console.log('\n🧪 Test 4: Agent Memory Search')
try {
  const res = await fetch('http://localhost:8787/asi/memory/search', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      query: 'handicraft export test',
      topK: 3,
      tenant: 'test-tenant'
    }),
  })
  const data = await res.json()
  if (data.success) {
    console.log(`   Results: ${data.count} matches ✅`)
  } else {
    console.log(`   ⚠️ ${data.error || 'Vector index not configured in dev'}`)
  }
} catch (e) {
  console.log(`   ❌ ${e.message}`)
}

// Test 5: Status Endpoint
console.log('\n🧪 Test 5: Agent Status')
try {
  const res = await fetch('http://localhost:8787/asi/status')
  const data = await res.json()
  console.log(`   Region: ${data.region}`)
  console.log(`   Memory count: ${data.memory_lattice.count}`)
  console.log(`   Vector index: ${data.memory_lattice.vector_index}`)
  console.log(`   KV store: ${data.memory_lattice.kv_store}`)
  console.log(`   Agents: ${data.agents.join(', ')}`)
} catch (e) {
  console.log(`   ❌ ${e.message}`)
}

// Test 6: Countries Endpoint
console.log('\n🧪 Test 6: ASEAN Countries')
try {
  const res = await fetch('http://localhost:8787/asi/countries')
  const data = await res.json()
  console.log(`   Countries: ${data.count}`)
  console.log(`   List: ${data.countries.map(c => `${c.flag} ${c.name}`).join(', ')}`)
} catch (e) {
  console.log(`   ❌ ${e.message}`)
}

// Test 7: Timeout Protection (verify agent doesn't hang)
console.log('\n🧪 Test 7: Pipeline Timeout Protection')
const timeoutStart = Date.now()
try {
  // Send a task that might take long - if it times out gracefully, that's good
  const res = await fetch('http://localhost:8787/asi/orchestrate', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      task: 'Analyze the entire history of Southeast Asian trade patterns and produce a comprehensive economic report',
    }),
  })
  const data = await res.json()
  const elapsed = Date.now() - timeoutStart
  if (data.error) {
    console.log(`   Graceful error: ${data.error}`)
    console.log(`   Elapsed: ${elapsed}ms`)
    if (elapsed < 45000) {
      console.log(`   Timeout protection: ✅ (failed fast in <45s)`)
    }
  } else {
    console.log(`   Completed in ${elapsed}ms`)
  }
} catch (e) {
  const elapsed = Date.now() - timeoutStart
  console.log(`   Error after ${elapsed}ms: ${e.message}`)
}

console.log('\n' + '='.repeat(60))
console.log('🎯 All MCP integration tests complete!')
console.log('='.repeat(60) + '\n')