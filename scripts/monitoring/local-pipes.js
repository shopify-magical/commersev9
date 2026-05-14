#!/usr/bin/env node

const fs = require('fs');
const { spawn, exec } = require('child_process');
const readline = require('readline');

/**
 * Local Pipe System for Ubuntu Development
 * Implements various pipe patterns that work entirely on your local system
 */

class LocalPipeSystem {
  constructor() {
    this.pipes = new Map();
    this.running = new Set();
  }

  // 1. Unix-style anonymous pipes
  createAnonymousPipe(command1, command2) {
    return new Promise((resolve, reject) => {
      const proc1 = spawn(command1.cmd, command1.args, { shell: true });
      const proc2 = spawn(command2.cmd, command2.args, { shell: true });

      proc1.stdout.pipe(proc2.stdin);
      proc2.stdout.pipe(process.stdout);

      proc1.stderr.pipe(process.stderr);
      proc2.stderr.pipe(process.stderr);

      proc2.on('close', (code) => {
        resolve({ exitCode: code });
      });

      proc1.on('error', reject);
      proc2.on('error', reject);
    });
  }

  // 2. Named pipes (FIFO)
  createNamedPipe(pipeName) {
    const pipePath = `/tmp/${pipeName}`;
    
    return new Promise((resolve, reject) => {
      exec(`mkfifo ${pipePath}`, (error) => {
        if (error && !error.message.includes('File exists')) {
          reject(error);
          return;
        }
        resolve(pipePath);
      });
    });
  }

  // 3. File-based pipe for data streaming
  createFilePipe(inputFile, outputFile, transformer = null) {
    const readStream = fs.createReadStream(inputFile);
    const writeStream = fs.createWriteStream(outputFile);

    if (transformer) {
      readStream.pipe(transformer).pipe(writeStream);
    } else {
      readStream.pipe(writeStream);
    }

    return new Promise((resolve, reject) => {
      writeStream.on('finish', resolve);
      readStream.on('error', reject);
      writeStream.on('error', reject);
    });
  }

  // 4. Process substitution pipe
  createProcessSubstitution(command, callback) {
    const proc = spawn(command, { shell: true });
    
    proc.stdout.on('data', (data) => {
      callback(data.toString());
    });

    proc.stderr.on('data', (data) => {
      console.error(`Error: ${data}`);
    });

    return proc;
  }

  // 5. Security event processing pipe
  createSecurityEventPipe() {
    const pipeline = [
      this.validateEvent,
      this.enrichWithLocalGeoIP,
      this.analyzeWithLocalRules,
      this.checkLocalThreats,
      this.createLocalAlert
    ];

    return async (event) => {
      let result = event;
      for (const stage of pipeline) {
        try {
          result = await stage.call(this, result);
        } catch (error) {
          console.error(`Pipeline stage failed:`, error);
          break;
        }
      }
      return result;
    };
  }

  // Security pipeline stages
  async validateEvent(event) {
    if (!event.id || !event.type || !event.timestamp) {
      throw new Error('Invalid event structure');
    }
    return event;
  }

  async enrichWithLocalGeoIP(event) {
    if (event.ipAddress) {
      const geoData = await this.getLocalGeoIP(event.ipAddress);
      event.geoData = geoData;
    }
    return event;
  }

  async analyzeWithLocalRules(event) {
    const rules = this.loadLocalRules();
    event.analysis = this.applyRules(event, rules);
    return event;
  }

  async checkLocalThreats(event) {
    const threats = this.checkThreatPatterns(event);
    event.threats = threats;
    return event;
  }

  async createLocalAlert(event) {
    if (event.threats.length > 0) {
      const alert = {
        id: `alert-${Date.now()}`,
        timestamp: new Date().toISOString(),
        event: event,
        severity: this.calculateSeverity(event.threats),
        status: 'open'
      };
      
      await this.saveAlert(alert);
      return { ...event, alert };
    }
    return event;
  }

  // Local GeoIP lookup (using Ubuntu's geoiplookup)
  async getLocalGeoIP(ip) {
    return new Promise((resolve, reject) => {
      exec(`geoiplookup ${ip}`, (error, stdout) => {
        if (error) {
          resolve({ country: 'Unknown', city: 'Unknown' });
          return;
        }
        
        const match = stdout.match(/GeoIP Country Edition: ([A-Z]{2}), (.+)/);
        if (match) {
          resolve({ 
            country: match[1], 
            countryName: match[2].trim() 
          });
        } else {
          resolve({ country: 'Unknown', city: 'Unknown' });
        }
      });
    });
  }

  // Local threat detection rules
  loadLocalRules() {
    return {
      suspiciousCountries: ['CN', 'RU', 'KP', 'IR'],
      highRiskPorts: [22, 23, 80, 443, 3389],
      suspiciousUserAgents: ['sqlmap', 'nikto', 'nmap'],
      rateLimitThreshold: 100 // requests per minute
    };
  }

  applyRules(event, rules) {
    const violations = [];
    
    if (event.geoData && rules.suspiciousCountries.includes(event.geoData.country)) {
      violations.push('Suspicious country detected');
    }
    
    if (event.userAgent && rules.suspiciousUserAgents.some(ua => 
        event.userAgent.toLowerCase().includes(ua.toLowerCase()))) {
      violations.push('Suspicious user agent detected');
    }
    
    return {
      violations,
      riskScore: violations.length * 10
    };
  }

  checkThreatPatterns(event) {
    const threats = [];
    
    if (event.analysis && event.analysis.violations.length > 0) {
      threats.push(...event.analysis.violations);
    }
    
    // Check for common attack patterns
    if (event.data && typeof event.data === 'string') {
      const sqlPatterns = ['union select', 'drop table', 'insert into', 'delete from'];
      if (sqlPatterns.some(pattern => 
          event.data.toLowerCase().includes(pattern))) {
        threats.push('SQL injection attempt detected');
      }
    }
    
    return threats;
  }

  calculateSeverity(threats) {
    if (threats.length >= 3) return 'critical';
    if (threats.length >= 2) return 'high';
    if (threats.length >= 1) return 'medium';
    return 'low';
  }

  async saveAlert(alert) {
    const alertFile = `/tmp/security-alerts.json`;
    let alerts = [];
    
    try {
      if (fs.existsSync(alertFile)) {
        const data = fs.readFileSync(alertFile, 'utf8');
        alerts = JSON.parse(data);
      }
    } catch (error) {
      console.error('Error reading alerts file:', error);
    }
    
    alerts.push(alert);
    
    // Keep only last 1000 alerts
    if (alerts.length > 1000) {
      alerts = alerts.slice(-1000);
    }
    
    fs.writeFileSync(alertFile, JSON.stringify(alerts, null, 2));
  }

  // 6. Log processing pipe
  createLogProcessingPipe(logFile, outputDir) {
    const pipeline = [
      this.readLogFile,
      this.parseLogLines,
      this.filterSecurityEvents,
      this.enrichLogEvents,
      this.writeProcessedLogs
    ];

    return async () => {
      for (const stage of pipeline) {
        await stage.call(this, logFile, outputDir);
      }
    };
  }

  async readLogFile(logFile, outputDir) {
    if (!fs.existsSync(logFile)) {
      throw new Error(`Log file not found: ${logFile}`);
    }
    this.currentLogs = fs.readFileSync(logFile, 'utf8').split('\n');
    return this.currentLogs;
  }

  async parseLogLines(logFile, outputDir) {
    this.parsedLogs = this.currentLogs
      .filter(line => line.trim())
      .map(line => this.parseLogLine(line))
      .filter(parsed => parsed !== null);
    return this.parsedLogs;
  }

  parseLogLine(line) {
    // Common log format parser
    const regex = /^(\S+) \S+ \S+ \[([\w:\/]+\s[+\-]\d{4})\] "(\S+) (\S+) (\S+)" (\d{3}) (\d+) "([^"]*)" "([^"]*)"/;
    const match = line.match(regex);
    
    if (match) {
      return {
        ip: match[1],
        timestamp: match[2],
        method: match[3],
        path: match[4],
        protocol: match[5],
        status: parseInt(match[6]),
        size: parseInt(match[7]),
        referer: match[8],
        userAgent: match[9],
        raw: line
      };
    }
    return null;
  }

  async filterSecurityEvents(logFile, outputDir) {
    this.securityEvents = this.parsedLogs.filter(log => 
      log.status >= 400 || // Error responses
      log.path.includes('/admin') || // Admin access
      log.path.includes('/api') || // API calls
      log.userAgent.includes('bot') || // Bot traffic
      log.status === 401 || // Unauthorized
      log.status === 403 // Forbidden
    );
    return this.securityEvents;
  }

  async enrichLogEvents(logFile, outputDir) {
    for (const event of this.securityEvents) {
      event.geoData = await this.getLocalGeoIP(event.ip);
      event.analysis = this.applyRules(event, this.loadLocalRules());
    }
    return this.securityEvents;
  }

  async writeProcessedLogs(logFile, outputDir) {
    if (!fs.existsSync(outputDir)) {
      fs.mkdirSync(outputDir, { recursive: true });
    }
    
    const outputFile = `${outputDir}/processed-security-events-${Date.now()}.json`;
    fs.writeFileSync(outputFile, JSON.stringify(this.securityEvents, null, 2));
    console.log(`Processed ${this.securityEvents.length} security events to ${outputFile}`);
  }

  // 7. Real-time monitoring pipe
  createRealTimeMonitor(command, callback) {
    const proc = spawn(command.cmd, command.args, { shell: true });
    const rl = readline.createInterface({
      input: proc.stdout,
      crlfDelay: Infinity
    });

    rl.on('line', (line) => {
      try {
        const event = JSON.parse(line);
        callback(event);
      } catch (error) {
        // Handle non-JSON lines
        callback({ raw: line, timestamp: new Date().toISOString() });
      }
    });

    return proc;
  }

  // 8. Data transformation pipe
  createTransformPipe(input, transforms) {
    let result = input;
    
    for (const transform of transforms) {
      result = transform(result);
    }
    
    return result;
  }
}

// Example usage
async function demonstrateLocalPipes() {
  const pipeSystem = new LocalPipeSystem();
  
  console.log('🔧 Local Pipe System Demo\n');
  
  // 1. Anonymous pipe demo
  console.log('1. Anonymous Pipe Demo:');
  await pipeSystem.createAnonymousPipe(
    { cmd: 'ls -la', args: [] },
    { cmd: 'grep ".js"', args: [] }
  );
  
  // 2. Named pipe demo
  console.log('\n2. Named Pipe Demo:');
  const pipePath = await pipeSystem.createNamedPipe('test-pipe');
  console.log(`Created named pipe: ${pipePath}`);
  
  // 3. Security event processing demo
  console.log('\n3. Security Event Processing Demo:');
  const securityPipe = pipeSystem.createSecurityEventPipe();
  
  const testEvent = {
    id: 'test-1',
    type: 'login_attempt',
    timestamp: new Date().toISOString(),
    ipAddress: '8.8.8.8',
    userAgent: 'Mozilla/5.0 Test Browser',
    data: '{"username":"admin","password":"test"}'
  };
  
  const processedEvent = await securityPipe(testEvent);
  console.log('Processed event:', JSON.stringify(processedEvent, null, 2));
  
  // 4. Transform pipe demo
  console.log('\n4. Transform Pipe Demo:');
  const numbers = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
  const transforms = [
    arr => arr.filter(n => n % 2 === 0),  // Filter even numbers
    arr => arr.map(n => n * 2),           // Double them
    arr => arr.reduce((sum, n) => sum + n, 0) // Sum them
  ];
  
  const result = pipeSystem.createTransformPipe(numbers, transforms);
  console.log(`Transform result: ${result}`);
  
  console.log('\n✅ Local pipe system working correctly!');
}

// Export for use in other modules
module.exports = LocalPipeSystem;

// Run demo if called directly
if (require.main === module) {
  demonstrateLocalPipes().catch(console.error);
}
