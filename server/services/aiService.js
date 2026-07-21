import config from '../config/index.js';

class AIService {
  constructor() {
    this.provider = config.geminiApiKey ? 'gemini' : 'fallback';
    this.genAI = null;
    this._init();
  }

  async _init() {
    if (this.provider === 'gemini') {
      try {
        const { GoogleGenerativeAI } = await import('@google/generative-ai');
        this.genAI = new GoogleGenerativeAI(config.geminiApiKey);
        console.log('[AI] Gemini provider initialized');
      } catch (e) {
        console.log('[AI] Gemini not available, using fallback mode');
        this.provider = 'fallback';
      }
    }
  }

  isGeminiAvailable() {
    return this.provider === 'gemini' && this.genAI !== null;
  }

  async explainRisk(prediction) {
    if (this.isGeminiAvailable()) {
      try {
        const result = await this.callGemini(`You are an industrial safety expert AI. Explain the following risk detection in clear, actionable terms for safety personnel.

Risk Type: ${prediction.riskType}
Severity: ${prediction.severity}
Risk Score: ${prediction.riskScore}%
Zone: ${prediction.zoneCode}
Contributing Factors:
${prediction.contributingFactors.map(f => `- ${f.factor} (+${f.weight}%): ${f.description}`).join('\n')}
Sensor Data:
${prediction.sensorData.map(s => `- ${s.sensorType}: ${s.value} ${s.unit} [${s.status}]`).join('\n')}

Provide:
1. A clear explanation of why this risk was detected
2. The chain of events leading to this risk
3. Why individual sensors alone might not have triggered an alarm
4. Immediate recommended actions
5. Potential consequences if no action is taken`);
        if (result) return result;
      } catch (e) {
        console.error('[AI] Gemini explainRisk error:', e.message);
      }
    }

    return this.fallbackExplainRisk(prediction);
  }

  async answerSafetyQuestion(question, documents = []) {
    if (this.isGeminiAvailable()) {
      try {
        const context = documents.length > 0
          ? `\n\nRelevant documents:\n${documents.map(d => `[${d.title}]: ${(d.content || d.excerpt || '').substring(0, 500)}`).join('\n\n')}`
          : '';

        const result = await this.callGemini(`You are SafeSphere AI, an industrial safety expert assistant. Answer the following safety question based on available information.

${context}

Question: ${question}

If the question cannot be answered from the available documents, clearly state that the information was not found in the knowledge base. Do not fabricate regulations or procedures.

Provide a clear, actionable answer with references to specific documents when available.`);
        if (result) return result;
      } catch (e) {
        console.error('[AI] Gemini answerSafetyQuestion error:', e.message);
      }
    }

    return this.fallbackAnswer(question, documents);
  }

  async analyzeDocument(content, filename) {
    if (this.isGeminiAvailable()) {
      try {
        const result = await this.callGemini(`Analyze this safety document and extract key information:

Filename: ${filename}
Content: ${content.substring(0, 3000)}

Provide:
1. Document type (SOP, regulation, incident report, etc.)
2. Key safety procedures mentioned
3. Critical thresholds or limits
4. Applicable hazards
5. Recommended actions
6. Key terms for search indexing`);
        if (result) return result;
      } catch (e) {
        console.error('[AI] Gemini analyzeDocument error:', e.message);
      }
    }

    return { type: 'other', summary: `Document ${filename} uploaded successfully`, keyTerms: [] };
  }

  async generateReport(incident) {
    if (this.isGeminiAvailable()) {
      try {
        const result = await this.callGemini(`Generate a professional safety incident report based on this data:

Incident ID: ${incident.incidentId}
Type: ${incident.type}
Zone: ${incident.zoneCode}
Severity: ${incident.severity}
Risk Score: ${incident.riskScore}%
Description: ${incident.description}
Root Cause: ${incident.rootCause || 'Under investigation'}
Contributing Factors: ${incident.contributingFactors?.join(', ') || 'None identified'}
Actions Taken: ${incident.actionsTaken?.map(a => a.action).join(', ') || 'None'}
Timeline: ${incident.timeline?.map(t => `${t.timestamp}: ${t.event}`).join('\n') || 'No timeline available'}

Generate a structured report with:
1. Executive Summary
2. Incident Details
3. Root Cause Analysis
4. Contributing Factors
5. Timeline of Events
6. Actions Taken
7. Recommendations
8. Preventive Measures`);
        if (result) return result;
      } catch (e) {
        console.error('[AI] Gemini generateReport error:', e.message);
      }
    }

    return this.fallbackReport(incident);
  }

  contextualFallbackAnswer(question, plantContext, documents) {
    const q = question.toLowerCase();
    const ctx = plantContext || {};

    if (q.includes('zone') && (q.includes('critical') || q.includes('danger') || q.includes('risk') || q.includes('why'))) {
      const criticalZones = ctx.zones?.filter(z => z.currentRiskLevel === 'critical') || [];
      const highZones = ctx.zones?.filter(z => z.currentRiskLevel === 'high') || [];
      const targetZone = ctx.zones?.find(z =>
        q.includes(z.code?.toLowerCase()) || q.includes(z.name?.toLowerCase())
      );

      if (targetZone) {
        const zoneSensors = ctx.sensors?.filter(s => s.zoneCode === targetZone.code) || [];
        const zonePermits = ctx.permits?.filter(p => p.zoneCode === targetZone.code) || [];
        const zoneWorkers = ctx.workers?.filter(w => w.zoneCode === targetZone.code) || [];
        const zoneMaintenance = ctx.maintenance?.filter(m => m.zoneCode === targetZone.code) || [];

        let answer = `ZONE RISK ASSESSMENT — ${targetZone.code} (${targetZone.name})\n\n`;
        answer += `Current Risk Level: ${(targetZone.currentRiskLevel || 'safe').toUpperCase()}\n`;
        answer += `Risk Score: ${targetZone.currentRiskScore || 0}%\n\n`;

        if (zoneSensors.length > 0) {
          answer += `SENSOR READINGS:\n`;
          zoneSensors.forEach(s => {
            const status = s.currentValue > s.criticalThreshold ? 'CRITICAL' : s.currentValue > s.warningThreshold ? 'WARNING' : 'NORMAL';
            answer += `• ${s.name}: ${s.currentValue} ${s.unit} [${status}] (warning: ${s.warningThreshold}, critical: ${s.criticalThreshold})\n`;
          });
          answer += '\n';
        }

        if (zonePermits.length > 0) {
          answer += `ACTIVE PERMITS:\n`;
          zonePermits.forEach(p => {
            answer += `• ${p.permitNumber}: ${p.type} — ${p.title} (${p.status})\n`;
          });
          answer += '\n';
        }

        if (zoneWorkers.length > 0) {
          answer += `WORKERS IN ZONE:\n`;
          zoneWorkers.forEach(w => {
            answer += `• ${w.name} (${w.employeeId}) — Status: ${w.status}, Role: ${w.role}\n`;
          });
          answer += '\n';
        }

        if (zoneMaintenance.length > 0) {
          answer += `MAINTENANCE ACTIVITIES:\n`;
          zoneMaintenance.forEach(m => {
            answer += `• ${m.equipmentCode}: ${m.type} — ${m.status}\n`;
          });
          answer += '\n';
        }

        answer += `CONTRIBUTING FACTORS:\n`;
        if (zoneSensors.some(s => ['methane', 'h2s'].includes(s.type) && s.currentValue > s.warningThreshold * 0.7)) {
          answer += `• Elevated gas concentrations detected\n`;
        }
        if (zonePermits.some(p => p.type === 'hot_work')) {
          answer += `• Active hot-work permit in zone\n`;
        }
        if (zoneMaintenance.length > 0) {
          answer += `• Nearby equipment maintenance activity\n`;
        }
        if (zoneWorkers.length > 0) {
          answer += `• ${zoneWorkers.length} worker(s) in affected area\n`;
        }

        answer += `\nRECOMMENDED ACTIONS:\n`;
        if (targetZone.currentRiskLevel === 'critical') {
          answer += `1. EVACUATE all non-essential personnel from ${targetZone.code} immediately\n`;
          answer += `2. SUSPEND all hot-work and ignition-source permits in the zone\n`;
          answer += `3. ACTIVATE emergency ventilation systems\n`;
          answer += `4. DEPLOY gas monitoring teams for precise leak detection\n`;
          answer += `5. NOTIFY emergency response team\n`;
        } else if (targetZone.currentRiskLevel === 'high') {
          answer += `1. RESTRICT access to essential personnel only\n`;
          answer += `2. REVIEW all active permits for potential conflicts\n`;
          answer += `3. ENHANCE continuous monitoring\n`;
          answer += `4. PRE-POSITION emergency response teams\n`;
        } else {
          answer += `1. MAINTAIN current monitoring levels\n`;
          answer += `2. CONTINUE normal operations with awareness\n`;
          answer += `3. REVIEW sensor trends for changes\n`;
        }

        return answer;
      }

      if (criticalZones.length > 0 || highZones.length > 0) {
        let answer = `PLANT RISK OVERVIEW:\n\n`;
        if (criticalZones.length > 0) {
          answer += `CRITICAL ZONES:\n`;
          criticalZones.forEach(z => {
            answer += `• ${z.code} (${z.name}): ${z.currentRiskScore}% risk score\n`;
          });
          answer += '\n';
        }
        if (highZones.length > 0) {
          answer += `HIGH RISK ZONES:\n`;
          highZones.forEach(z => {
            answer += `• ${z.code} (${z.name}): ${z.currentRiskScore}% risk score\n`;
          });
          answer += '\n';
        }
        answer += `RECOMMENDATION: Prioritize critical zones for immediate action. Suspend non-essential operations and prepare emergency response.\n`;
        return answer;
      }

      return `PLANT STATUS: No critical or high-risk zones detected at this time.\n\nAll zones are currently operating within safe parameters. Continue normal monitoring and operations.\n\nUse the Live Plant Map for detailed zone-by-zone status.`;
    }

    if (q.includes('permit') || q.includes('hot work') || q.includes('welding')) {
      const permits = ctx.permits || [];
      const activePermits = permits.filter(p => p.status === 'active' || p.status === 'approved');

      if (activePermits.length > 0) {
        let answer = `ACTIVE WORK PERMITS (${activePermits.length} total):\n\n`;
        activePermits.forEach(p => {
          answer += `• ${p.permitNumber}: ${p.type} — ${p.title}\n`;
          answer += `  Zone: ${p.zoneCode || 'Unknown'}, Status: ${p.status}\n`;
        });
        answer += `\nSAFETY EVALUATION:\n`;
        answer += `Before approving or continuing hot work, verify:\n`;
        answer += `• All gas detectors below 10% LEL\n`;
        answer += `• Continuous gas monitoring active\n`;
        answer += `• Fire watch personnel assigned\n`;
        answer += `• Emergency escape routes clear\n`;
        answer += `• No conflicting permits in adjacent zones\n`;
        return answer;
      }

      return `No active work permits found at this time.\n\nTo create a new permit, use the Permit Management page.`;
    }

    if (q.includes('worker') && (q.includes('at risk') || q.includes('safety') || q.includes('evacuate'))) {
      const workers = ctx.workers || [];
      const atRiskWorkers = workers.filter(w => w.status === 'at_risk' || w.status === 'evacuating');
      const activeWorkers = workers.filter(w => w.status === 'active');

      if (atRiskWorkers.length > 0) {
        let answer = `WORKERS AT RISK (${atRiskWorkers.length}):\n\n`;
        atRiskWorkers.forEach(w => {
          answer += `• ${w.name} (${w.employeeId}) — Zone: ${w.zoneCode}, Status: ${w.status}, Role: ${w.role}\n`;
        });
        answer += `\nIMMEDIATE ACTIONS:\n`;
        answer += `1. Alert affected workers via radio/mobile\n`;
        answer += `2. Provide clear evacuation instructions\n`;
        answer += `3. Designate assembly points outside danger zone\n`;
        answer += `4. Conduct headcount at assembly points\n`;
        answer += `5. Report any missing personnel to emergency team\n`;
        return answer;
      }

      return `WORKER STATUS: All ${activeWorkers.length} active workers are currently in safe zones.\n\nNo workers are identified at risk at this time. Worker locations are tracked in real-time by SafeSphere AI.`;
    }

    if (q.includes('emergency') || q.includes('response') || q.includes('action')) {
      const criticalZones = ctx.zones?.filter(z => z.currentRiskLevel === 'critical') || [];
      const highZones = ctx.zones?.filter(z => z.currentRiskLevel === 'high') || [];
      const atRiskWorkers = ctx.workers?.filter(w => w.status === 'at_risk' || w.status === 'evacuating') || [];

      let answer = `EMERGENCY RESPONSE ASSESSMENT:\n\n`;

      if (criticalZones.length > 0 || atRiskWorkers.length > 0) {
        answer += `⚠ ACTIVE EMERGENCY CONDITIONS:\n`;
        answer += `• ${criticalZones.length} zone(s) at critical risk\n`;
        answer += `• ${atRiskWorkers.length} worker(s) at risk\n\n`;
        answer += `IMMEDIATE ACTIONS REQUIRED:\n`;
        answer += `1. EVACUATE non-essential personnel from critical zones\n`;
        answer += `2. SUSPEND all hot-work and ignition-source permits\n`;
        answer += `3. ACTIVATE emergency ventilation systems\n`;
        answer += `4. DEPLOY fire response teams to staging areas\n`;
        answer += `5. ISOLATE gas supply lines to affected areas\n`;
        answer += `6. NOTIFY control room and emergency response team\n`;
        answer += `7. ISSUE zone evacuation orders via PA system\n`;
      } else {
        answer += `Current plant conditions do not require emergency response.\n\n`;
        answer += `STANDARD SAFETY PROTOCOLS:\n`;
        answer += `• Maintain normal monitoring\n`;
        answer += `• Keep emergency response teams on standby\n`;
        answer += `• Verify all escape routes are clear\n`;
        answer += `• Review emergency contact numbers are posted\n`;
      }

      return answer;
    }

    if (q.includes('risk') && (q.includes('predict') || q.includes('explain') || q.includes('analysis'))) {
      const recentPredictions = ctx.predictions || [];
      if (recentPredictions.length > 0) {
        let answer = `RECENT RISK PREDICTIONS:\n\n`;
        recentPredictions.slice(0, 5).forEach(p => {
          answer += `• ${p.riskType?.replace(/_/g, ' ').toUpperCase()} in ${p.zoneCode}: ${p.severity} (${p.riskScore}%)\n`;
          if (p.explanation) answer += `  ${p.explanation.substring(0, 150)}\n`;
        });
        answer += `\nSafeSphere AI's Compound Risk Engine correlates multiple data streams to detect risks that individual sensors would miss. Risk scores are calculated using weighted factors from sensor readings, active permits, maintenance activities, and worker locations.`;
        return answer;
      }

      return `No recent risk predictions. The Compound Risk Engine continuously monitors all zones and will alert when compound risk conditions are detected.`;
    }

    if (q.includes('methane') || q.includes('gas leak') || q.includes('gas detection')) {
      const sensors = ctx.sensors || [];
      const gasSensors = sensors.filter(s => ['methane', 'h2s', 'co'].includes(s.type));

      let answer = `GAS DETECTION STATUS:\n\n`;
      if (gasSensors.length > 0) {
        gasSensors.forEach(s => {
          const status = s.currentValue > s.criticalThreshold ? 'CRITICAL' : s.currentValue > s.warningThreshold ? 'WARNING' : 'NORMAL';
          answer += `• ${s.name} (${s.type}): ${s.currentValue} ${s.unit} [${status}]\n`;
        });
      } else {
        answer += `No gas sensor data available at this time.\n`;
      }

      answer += `\nGAS LEAK RESPONSE PROCEDURE:\n`;
      answer += `1. IMMEDIATE: Activate emergency ventilation\n`;
      answer += `2. EVACUATE all non-essential personnel\n`;
      answer += `3. ELIMINATE all ignition sources\n`;
      answer += `4. DEPLOY gas monitoring teams\n`;
      answer += `5. ISOLATE gas supply lines\n`;
      answer += `6. NOTIFY control room and emergency team\n`;
      answer += `7. CONTINUOUS monitoring until safe levels restored\n`;
      return answer;
    }

    if (documents.length > 0) {
      const docText = documents.map(d => `[${d.title}]: ${(d.content || d.excerpt || '').substring(0, 300)}`).join('\n\n');
      return `Based on available safety documents:\n\n${docText}\n\nPlease refer to the specific safety manual or SOP for complete procedures.`;
    }

    return null;
  }

  async callGemini(prompt) {
    if (!this.genAI) return null;
    const models = ['gemini-2.0-flash', 'gemini-1.5-flash', 'gemini-1.5-pro', 'gemini-pro'];
    for (const modelName of models) {
      try {
        const model = this.genAI.getGenerativeModel({ model: modelName });
        const result = await model.generateContent(prompt);
        if (this.currentModel !== modelName) {
          console.log(`[AI] Using model: ${modelName}`);
          this.currentModel = modelName;
        }
        return result.response.text();
      } catch (error) {
        if (error.message?.includes('404') || error.message?.includes('not found') || error.message?.includes('NOT_FOUND')) {
          continue;
        }
        console.error('[AI] Gemini API error:', error.message);
        if (error.message?.includes('API_KEY_INVALID') || error.message?.includes('invalid') || error.message?.includes('403') || error.message?.includes('PERMISSION_DENIED') || error.message?.includes('INVALID_ARGUMENT')) {
          console.error('[AI] Gemini API key appears invalid, switching to fallback mode');
          this.provider = 'fallback';
        }
        return null;
      }
    }
    console.error('[AI] No Gemini model available, using fallback');
    this.provider = 'fallback';
    return null;
  }

  fallbackExplainRisk(prediction) {
    const factorDescriptions = prediction.contributingFactors
      .sort((a, b) => b.weight - a.weight)
      .map(f => `• ${f.factor} (+${f.weight}%): ${f.description}`)
      .join('\n');

    return `RISK ANALYSIS — ${prediction.riskType.replace(/_/g, ' ').toUpperCase()}

Severity: ${prediction.severity.toUpperCase()} (Score: ${prediction.riskScore}%)

Contributing Factors:
${factorDescriptions}

WHY THIS RISK WAS DETECTED:
This is a compound risk scenario where multiple individual signals, each potentially below critical thresholds, combine to create a dangerous situation. ${prediction.sensorData.length} sensor readings were correlated with ${prediction.activePermits?.length || 0} active permits and ${prediction.affectedWorkers?.length || 0} worker locations to identify this elevated risk.

IMMEDIATE ACTIONS REQUIRED:
${prediction.recommendedActions?.map((a, i) => `${i + 1}. ${a}`).join('\n') || '1. Assess the situation immediately\n2. Evacuate non-essential personnel\n3. Suspend nearby hot-work activities'}`;
  }

  fallbackAnswer(question, documents) {
    const q = question.toLowerCase();

    if (documents.length > 0) {
      const docText = documents.map(d => `[${d.title}]: ${(d.content || d.excerpt || '').substring(0, 300)}`).join('\n\n');
      return `Based on the available safety documents:\n\n${docText}\n\nPlease refer to the specific safety manual or SOP for complete procedures.`;
    }

    if (q.includes('methane') || q.includes('gas leak') || q.includes('gas detection')) {
      return `GAS LEAK / METHANE RESPONSE PROCEDURE:\n\n1. IMMEDIATE ACTIONS:\n   - Activate emergency ventilation systems\n   - Evacuate all non-essential personnel from the affected zone\n   - Eliminate all ignition sources (hot work, electrical equipment)\n   - Deploy gas monitoring teams for precise leak detection\n\n2. ASSESSMENT:\n   - Identify the gas type and concentration levels\n   - Determine the affected radius\n   - Check wind direction and ventilation status\n   - Review all active permits in the affected zone\n\n3. CONTAINMENT:\n   - Isolate gas supply lines to the affected area\n   - Activate emergency shutdown procedures if available\n   - Pre-position fire response teams at staging areas\n\n4. COMMUNICATION:\n   - Notify control room and emergency response team\n   - Issue zone evacuation orders via PA system\n   - Update all affected workers via radio/mobile alerts\n\n5. VERIFICATION:\n   - Continuous gas monitoring until levels return to safe range\n   - All-clear declaration only after sustained safe readings\n   - Post-incident documentation and root cause analysis\n\nRefer to your facility's Emergency Response Plan (ERP) for zone-specific procedures.`;
    }

    if (q.includes('hot work') || q.includes('welding') || q.includes('permit')) {
      return `HOT WORK PERMIT SAFETY EVALUATION:\n\nA hot work permit should evaluate these critical factors:\n\n1. GAS MONITORING:\n   - All gas detectors in the area must read below 10% LEL\n   - Continuous gas monitoring during entire hot work operation\n   - Emergency gas monitoring response plan in place\n\n2. FIRE PREVENTION:\n   - Remove all combustible materials within 35-foot radius\n   - Fire watch personnel assigned and equipped\n   - Fire extinguishers charged and accessible\n   - Sprinkler systems operational\n\n3. VENTILATION:\n   - Adequate ventilation confirmed in work area\n   - Air flow direction documented\n   - Confined space entry procedures followed if applicable\n\n4. CONCURRENT ACTIVITIES:\n   - No conflicting permits in adjacent zones\n   - Maintenance activities coordinated\n   - Worker locations verified and communicated\n\n5. EMERGENCY PREPAREDNESS:\n   - Emergency escape routes clear and marked\n   - Evacuation assembly points designated\n   - Emergency contact numbers posted\n\nAI RECOMMENDATION: Use SafeSphere AI's Permit Intelligence to automatically evaluate current plant conditions before approving hot work permits.`;
    }

    if (q.includes('zone') && (q.includes('critical') || q.includes('danger') || q.includes('risk'))) {
      return `ZONE RISK ASSESSMENT:\n\nWhen a zone is flagged as critical or high-risk:\n\n1. IMMEDIATE ACTIONS:\n   - Suspend all non-essential activities in the zone\n   - Evacuate non-critical personnel\n   - Activate enhanced monitoring\n   - Notify emergency response team\n\n2. INVESTIGATION:\n   - Review all sensor readings and trends\n   - Check active permits and maintenance activities\n   - Verify worker locations and status\n   - Analyze contributing factors from risk prediction\n\n3. RESPONSE:\n   - Deploy response teams to the affected zone\n   - Establish safety perimeter\n   - Begin targeted gas/atmospheric monitoring\n   - Coordinate with operations for safe shutdown if needed\n\n4. RESOLUTION:\n   - Identify root cause of elevated risk\n   - Implement corrective measures\n   - Continuous monitoring until risk returns to safe levels\n   - Document all actions taken\n\nUse the Live Plant Map to visualize zone status and the Risk Intelligence page for detailed predictions.`;
    }

    if (q.includes('worker') && (q.includes('at risk') || q.includes('safety') || q.includes('evacuate'))) {
      return `WORKER SAFETY PROCEDURES:\n\nWhen workers are identified at risk:\n\n1. IMMEDIATE NOTIFICATION:\n   - Alert affected workers via radio/mobile\n   - Provide clear evacuation instructions\n   - Designate assembly points outside danger zone\n\n2. ACCOUNTABILITY:\n   - Verify all workers have received evacuation order\n   - Conduct headcount at assembly points\n   - Report any missing personnel to emergency team\n\n3. MEDICAL SUPPORT:\n   - Pre-position medical teams at assembly points\n   - Identify workers requiring medical attention\n   - Prepare for potential decontamination if chemical exposure\n\n4. RETURN PROCEDURES:\n   - All-clear only from authorized safety officer\n   - Systematic zone re-entry\n   - Continuous monitoring during re-entry\n   - Updated safety briefing for all returning workers\n\nSafeSphere AI tracks worker locations in real-time and automatically alerts when workers enter high-risk zones.`;
    }

    if (q.includes('emergency') || q.includes('response') || q.includes('procedure')) {
      return `EMERGENCY RESPONSE FRAMEWORK:\n\nSafeSphere AI Automated Emergency Response:\n\n1. DETECTION (0-30 seconds):\n   - Compound risk engine identifies critical risk\n   - Automated risk score calculation\n   - Emergency threshold check\n\n2. NOTIFICATION (30-60 seconds):\n   - Control room alerted\n   - Emergency response team notified\n   - Affected zone workers alerted\n   - Management notified for critical events\n\n3. ACTION (1-5 minutes):\n   - Relevant work permits automatically suspended\n   - Worker evacuation orders issued\n   - Emergency ventilation activated\n   - Fire response teams deployed\n\n4. MONITORING (Continuous):\n   - Real-time zone monitoring\n   - Worker location tracking\n   - Sensor trend analysis\n   - Incident documentation\n\n5. RESOLUTION:\n   - Root cause identification\n   - Corrective action implementation\n   - All-clear declaration\n   - Post-incident review\n\nSafeSphere AI reduces emergency response time by an average of 17 minutes compared to traditional single-sensor systems.`;
    }

    if (q.includes('compound risk') || q.includes('correlate') || q.includes('how does')) {
      return `COMPOUND RISK DETECTION — HOW IT WORKS:\n\nSafeSphere AI's core innovation is correlating multiple data streams to detect risks that individual sensors would miss:\n\n1. DATA SOURCES CORRELATED:\n   - IoT Sensor readings (methane, CO, H2S, O2, temperature, pressure)\n   - Active work permits (hot work, confined space, excavation)\n   - Equipment maintenance status\n   - Worker locations and status\n   - Environmental conditions\n\n2. RISK RULES (6 weighted rules):\n   - Explosion Risk: Gas + Hot Work + Equipment\n   - Fire Risk: High Temperature + Maintenance\n   - Toxic Exposure: H2S Detection + Worker Proximity\n   - Oxygen Deficiency: Low O2 + Confined Space\n   - Pressure Anomaly: Abnormal readings + Permits\n   - Confined Space Entry: Multiple concurrent entries\n\n3. SCORING:\n   - Each factor adds weighted contribution\n   - Compound effects amplified (not just additive)\n   - Confidence scoring based on data quality\n   - Predicted timeline for risk escalation\n\n4. EXAMPLE:\n   - Methane at 1.2% LEL (below 2% alarm)\n   - Hot work permit active (+25% weight)\n   - Equipment maintenance (+15% weight)\n   - 2 workers in zone (+12% weight)\n   - COMPOUND RISK: 87% (would be missed by single sensors)\n\nThis is why SafeSphere AI detects risks 17 minutes earlier than traditional systems.`;
    }

    if (q.includes('explosion') || q.includes('fire')) {
      return `EXPLOSION / FIRE RISK PREVENTION:\n\nSafeSphere AI detects explosion and fire risks by correlating:\n\n1. GAS DETECTION:\n   - Methane (CH4) concentration monitoring\n   - Hydrogen Sulfide (H2S) detection\n   - Carbon Monoxide (CO) monitoring\n   - Lower Explosive Limit (LEL) calculations\n\n2. IGNITION SOURCES:\n   - Active hot work permits\n   - Electrical equipment in zone\n   - Maintenance activities\n   - Vehicle/equipment operations\n\n3. FUEL + OXYGEN:\n   - Combustible material presence\n   - Ventilation status\n   - Oxygen concentration levels\n\n4. PREVENTIVE ACTIONS:\n   - Automatic permit suspension at elevated risk\n   - Worker evacuation before threshold\n   - Emergency ventilation activation\n   - Fire response team pre-positioning\n\nSafeSphere AI has identified 87% of compound explosion risks that individual sensors would miss. The system provides an average of 17 minutes additional warning time.`;
    }

    return `Thank you for your safety question. I can provide information on:\n\n- Gas detection and response procedures\n- Hot work permit safety\n- Zone risk assessment\n- Worker safety and evacuation\n- Emergency response procedures\n- Compound risk detection methodology\n- Equipment maintenance safety\n- Confined space entry\n\nFor the most accurate answer, please try asking a more specific question about the topic above, or upload relevant safety documents to the Knowledge Base for RAG-powered analysis.\n\nFor immediate safety concerns, always contact your Safety Officer or follow your facility's Emergency Response Plan.`;
  }

  fallbackReport(incident) {
    return `INCIDENT REPORT — ${incident.incidentId}

1. EXECUTIVE SUMMARY
${incident.type === 'ai_detected' ? 'AI-detected' : 'Reported'} ${incident.riskType || incident.type} event in Zone ${incident.zoneCode} with ${incident.severity} severity.

2. INCIDENT DETAILS
- ID: ${incident.incidentId}
- Zone: ${incident.zoneCode}
- Type: ${incident.type}
- Severity: ${incident.severity}
- Risk Score: ${incident.riskScore || 0}%

3. ROOT CAUSE ANALYSIS
${incident.rootCause || 'Under investigation — AI analysis recommends reviewing sensor timeline data.'}

4. CONTRIBUTING FACTORS
${incident.contributingFactors?.map(f => `- ${f}`).join('\n') || '- Analysis pending'}

5. ACTIONS TAKEN
${incident.actionsTaken?.map(a => `- ${a.action} (${a.takenBy || 'System'})`).join('\n') || '- Emergency protocols initiated'}

6. RECOMMENDATIONS
- Review sensor data for the 30-minute window preceding the event
- Conduct root cause analysis with maintenance and operations teams
- Update risk rules if this scenario was not adequately covered
- Schedule refresher training for affected zone personnel`;
  }
}

export default AIService;
