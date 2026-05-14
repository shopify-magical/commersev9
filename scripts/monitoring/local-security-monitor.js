#!/usr/bin/env node

/**
 * Local Security Monitor
 * Works entirely on your Ubuntu system using local pipes and services
 */

const fs = require('fs');
const { spawn, exec } = require('child_process');
const readline = require('readline');
const LocalPipeSystem = require('./local-pipes');

class LocalSecurityMonitor {
  constructor() {
    this.pipeSystem = new LocalPipeSystem();
    this.isRunning = false;
    this.alerts = [];
    this.metrics = {
      totalEvents: 0,
      threatsDetected: 0,
      alertsGenerated: 0,
      startTime: new Date()
    };
  }

  // Start local security monitoring
  async start() {
    console.log('🛡️  Starting Local Security Monitor on Ubuntu');
    console.log('==========================================');
    
    this.isRunning = true;
    
    // 1. Start log monitoring
    await this.startLogMonitoring();
    
    // 2. Start network monitoring
    await this.startNetworkMonitoring();
    
    // 3. Start process monitoring
    await this.startProcessMonitoring();
    
    // 4. Start file monitoring
    await this.startFileMonitoring();
    
    // 5. Start dashboard
    this.startDashboard();
    
    console.log('✅ Local security monitor started successfully');
    console.log('📊 Dashboard available at: http://localhost:3002');
    
    // Keep running
    this.keepAlive();
  }

  // 1. Log monitoring using local pipes
  async startLogMonitoring() {
    console.log('📋 Starting log monitoring...');
    
    // Monitor system logs
    const logMonitor = this.pipeSystem.createRealTimeMonitor(
      { cmd: 'tail -f /var/log/syslog', args: [] },
      (event) => this.processLogEvent(event)
    );
    
    // Monitor authentication logs
    const authMonitor = this.pipeSystem.createRealTimeMonitor(
      { cmd: 'tail -f /var/log/auth.log', args: [] },
      (event) => this.processAuthEvent(event)
    );
    
    // Monitor web server logs (if available)
    if (fs.existsSync('/var/log/nginx/access.log')) {
      const webMonitor = this.pipeSystem.createRealTimeMonitor(
        { cmd: 'tail -f /var/log/nginx/access.log', args: [] },
        (event) => this.processWebEvent(event)
      );
    }
  }

  // 2. Network monitoring using local commands
  async startNetworkMonitoring() {
    console.log('🌐 Starting network monitoring...');
    
    // Monitor network connections
    setInterval(async () => {
      try {
        const connections = await this.executeCommand('netstat -tuln');
        const suspicious = this.analyzeNetworkConnections(connections);
        if (suspicious.length > 0) {
          await this.generateAlert('network', 'Suspicious network connections detected', suspicious);
        }
      } catch (error) {
        console.error('Network monitoring error:', error);
      }
    }, 30000); // Every 30 seconds
  }

  // 3. Process monitoring
  async startProcessMonitoring() {
    console.log('⚙️  Starting process monitoring...');
    
    setInterval(async () => {
      try {
        const processes = await this.executeCommand('ps aux');
        const suspicious = this.analyzeProcesses(processes);
        if (suspicious.length > 0) {
          await this.generateAlert('process', 'Suspicious processes detected', suspicious);
        }
      } catch (error) {
        console.error('Process monitoring error:', error);
      }
    }, 60000); // Every minute
  }

  // 4. File monitoring
  async startFileMonitoring() {
    console.log('📁 Starting file monitoring...');
    
    // Monitor critical files
    const criticalFiles = [
      '/etc/passwd',
      '/etc/shadow',
      '/etc/hosts',
      '/var/log/auth.log'
    ];
    
    criticalFiles.forEach(file => {
      if (fs.existsSync(file)) {
        this.monitorFile(file);
      }
    });
  }

  // Process different types of events
  async processLogEvent(event) {
    this.metrics.totalEvents++;
    
    // Check for security-related log entries
    const securityKeywords = ['failed', 'error', 'denied', 'attack', 'intrusion', 'breach'];
    const logLine = event.raw || event.toString();
    
    if (securityKeywords.some(keyword => 
        logLine.toLowerCase().includes(keyword.toLowerCase()))) {
      await this.generateAlert('log', 'Security event in system log', { event: logLine });
    }
  }

  async processAuthEvent(event) {
    this.metrics.totalEvents++;
    
    const logLine = event.raw || event.toString();
    
    // Check for failed login attempts
    if (logLine.includes('Failed password') || logLine.includes('authentication failure')) {
      const ipMatch = logLine.match(/from (\d+\.\d+\.\d+\.\d+)/);
      if (ipMatch) {
        const ip = ipMatch[1];
        const geoData = await this.pipeSystem.getLocalGeoIP(ip);
        await this.generateAlert('auth', 'Failed login attempt', { 
          ip, 
          geoData, 
          logLine 
        });
      }
    }
  }

  async processWebEvent(event) {
    this.metrics.totalEvents++;
    
    const logLine = event.raw || event.toString();
    
    // Parse web log for suspicious activity
    if (logLine.includes('401') || logLine.includes('403') || logLine.includes('404')) {
      const ipMatch = logLine.match(/^(\d+\.\d+\.\d+\.\d+)/);
      if (ipMatch) {
        const ip = ipMatch[1];
        const geoData = await this.pipeSystem.getLocalGeoIP(ip);
        await this.generateAlert('web', 'Suspicious web request', { 
          ip, 
          geoData, 
          logLine 
        });
      }
    }
  }

  // Analysis methods
  analyzeNetworkConnections(connections) {
    const suspicious = [];
    const lines = connections.split('\n');
    
    lines.forEach(line => {
      // Check for suspicious ports or connections
      if (line.includes(':22') && line.includes('ESTABLISHED')) {
        // SSH connection - could be normal or suspicious
        const ipMatch = line.match(/\d+\.\d+\.\d+\.\d+/);
        if (ipMatch) {
          suspicious.push({
            type: 'ssh_connection',
            ip: ipMatch[0],
            details: line.trim()
          });
        }
      }
      
      // Check for connections to suspicious ports
      const suspiciousPorts = [4444, 5555, 6666, 7777, 8888, 9999];
      suspiciousPorts.forEach(port => {
        if (line.includes(`:${port} `)) {
          suspicious.push({
            type: 'suspicious_port',
            port,
            details: line.trim()
          });
        }
      });
    });
    
    return suspicious;
  }

  analyzeProcesses(processes) {
    const suspicious = [];
    const lines = processes.split('\n');
    
    lines.forEach(line => {
      // Check for suspicious processes
      const suspiciousProcesses = ['nc', 'ncat', 'netcat', 'nmap', 'nikto', 'sqlmap'];
      suspiciousProcesses.forEach(proc => {
        if (line.includes(proc) && !line.includes('grep')) {
          suspicious.push({
            type: 'suspicious_process',
            process: proc,
            details: line.trim()
          });
        }
      });
    });
    
    return suspicious;
  }

  // File monitoring
  monitorFile(filePath) {
    const initialStats = fs.statSync(filePath);
    
    setInterval(() => {
      try {
        const currentStats = fs.statSync(filePath);
        
        if (currentStats.mtime > initialStats.mtime) {
          this.generateAlert('file', `Critical file modified: ${filePath}`, {
            file: filePath,
            modified: currentStats.mtime
          });
        }
      } catch (error) {
        console.error(`File monitoring error for ${filePath}:`, error);
      }
    }, 5000); // Every 5 seconds
  }

  // Alert generation
  async generateAlert(type, message, details) {
    const alert = {
      id: `alert-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      type,
      message,
      details,
      timestamp: new Date().toISOString(),
      severity: this.calculateSeverity(type, details)
    };
    
    this.alerts.push(alert);
    this.metrics.alertsGenerated++;
    this.metrics.threatsDetected++;
    
    // Keep only last 100 alerts in memory
    if (this.alerts.length > 100) {
      this.alerts = this.alerts.slice(-100);
    }
    
    // Save to file
    await this.saveAlert(alert);
    
    // Log to console
    console.log(`🚨 ALERT [${alert.severity.toUpperCase()}] ${alert.message}`);
    
    // Send to dashboard
    this.sendToDashboard(alert);
  }

  calculateSeverity(type, details) {
    if (type === 'auth' && details.ip) return 'high';
    if (type === 'file') return 'critical';
    if (type === 'network' && details.some(d => d.type === 'suspicious_port')) return 'high';
    if (type === 'process') return 'medium';
    return 'low';
  }

  async saveAlert(alert) {
    const alertFile = '/tmp/local-security-alerts.json';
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

  // Simple web dashboard
  startDashboard() {
    const express = require('express');
    const app = express();
    
    app.get('/', (req, res) => {
      res.send(this.generateDashboardHTML());
    });
    
    app.get('/api/alerts', (req, res) => {
      res.json({
        alerts: this.alerts.slice(-20), // Last 20 alerts
        metrics: this.metrics
      });
    });
    
    app.get('/api/metrics', (req, res) => {
      res.json(this.metrics);
    });
    
    app.listen(3002, () => {
      console.log('📊 Dashboard started on port 3002');
    });
  }

  generateDashboardHTML() {
    return `
    <!DOCTYPE html>
    <html>
    <head>
        <title>Local Security Monitor</title>
        <style>
            body { font-family: Arial, sans-serif; margin: 20px; background: #f5f5f5; }
            .container { max-width: 1200px; margin: 0 auto; }
            .header { background: #2c3e50; color: white; padding: 20px; border-radius: 8px; margin-bottom: 20px; }
            .metrics { display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 20px; margin-bottom: 20px; }
            .metric { background: white; padding: 20px; border-radius: 8px; box-shadow: 0 2px 4px rgba(0,0,0,0.1); }
            .metric h3 { margin: 0 0 10px 0; color: #2c3e50; }
            .metric .value { font-size: 2em; font-weight: bold; color: #3498db; }
            .alerts { background: white; padding: 20px; border-radius: 8px; box-shadow: 0 2px 4px rgba(0,0,0,0.1); }
            .alert { padding: 10px; margin: 5px 0; border-radius: 4px; border-left: 4px solid; }
            .alert.critical { border-left-color: #e74c3c; background: #fdf2f2; }
            .alert.high { border-left-color: #f39c12; background: #fef9e7; }
            .alert.medium { border-left-color: #3498db; background: #ebf3fd; }
            .alert.low { border-left-color: #95a5a6; background: #ecf0f1; }
            .timestamp { font-size: 0.8em; color: #7f8c8d; }
            .refresh { position: fixed; top: 20px; right: 20px; background: #3498db; color: white; padding: 10px 20px; border: none; border-radius: 4px; cursor: pointer; }
        </style>
    </head>
    <body>
        <div class="container">
            <div class="header">
                <h1>🛡️ Local Security Monitor</h1>
                <p>Ubuntu-based security monitoring system</p>
            </div>
            
            <div class="metrics">
                <div class="metric">
                    <h3>Total Events</h3>
                    <div class="value" id="total-events">${this.metrics.totalEvents}</div>
                </div>
                <div class="metric">
                    <h3>Threats Detected</h3>
                    <div class="value" id="threats-detected">${this.metrics.threatsDetected}</div>
                </div>
                <div class="metric">
                    <h3>Alerts Generated</h3>
                    <div class="value" id="alerts-generated">${this.metrics.alertsGenerated}</div>
                </div>
                <div class="metric">
                    <h3>Uptime</h3>
                    <div class="value" id="uptime">${Math.floor((Date.now() - this.metrics.startTime) / 1000 / 60)}m</div>
                </div>
            </div>
            
            <div class="alerts">
                <h2>Recent Alerts</h2>
                <div id="alerts-container">
                    ${this.alerts.slice(-10).reverse().map(alert => `
                        <div class="alert ${alert.severity}">
                            <strong>${alert.message}</strong>
                            <div class="timestamp">${new Date(alert.timestamp).toLocaleString()}</div>
                            <pre>${JSON.stringify(alert.details, null, 2)}</pre>
                        </div>
                    `).join('')}
                </div>
            </div>
        </div>
        
        <button class="refresh" onclick="location.reload()">Refresh</button>
        
        <script>
            // Auto-refresh every 30 seconds
            setTimeout(() => location.reload(), 30000);
        </script>
    </body>
    </html>
    `;
  }

  sendToDashboard(alert) {
    // Dashboard will pick up new alerts on next refresh
    // Could also use WebSockets for real-time updates
  }

  // Utility methods
  async executeCommand(command) {
    return new Promise((resolve, reject) => {
      exec(command, (error, stdout, stderr) => {
        if (error) {
          reject(error);
          return;
        }
        resolve(stdout);
      });
    });
  }

  keepAlive() {
    setInterval(() => {
      if (this.isRunning) {
        // Update uptime
        const uptime = Math.floor((Date.now() - this.metrics.startTime) / 1000 / 60);
        console.log(`📊 Monitor running - Uptime: ${uptime}m | Events: ${this.metrics.totalEvents} | Threats: ${this.metrics.threatsDetected}`);
      }
    }, 60000); // Every minute
  }

  // Stop monitoring
  stop() {
    this.isRunning = false;
    console.log('🛑 Local security monitor stopped');
  }
}

// Start the monitor if run directly
if (require.main === module) {
  const monitor = new LocalSecurityMonitor();
  
  // Handle graceful shutdown
  process.on('SIGINT', () => {
    console.log('\n🛑 Received SIGINT, shutting down gracefully...');
    monitor.stop();
    process.exit(0);
  });
  
  process.on('SIGTERM', () => {
    console.log('\n🛑 Received SIGTERM, shutting down gracefully...');
    monitor.stop();
    process.exit(0);
  });
  
  // Start monitoring
  monitor.start().catch(console.error);
}

module.exports = LocalSecurityMonitor;
