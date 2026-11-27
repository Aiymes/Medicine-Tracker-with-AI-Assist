/**
 * MEDICINE TRACKER & AI ANALYZER
 * Complete Backend Logic (Code.gs) - V7 (Full Audit History + Fast Gemini V6)
 */

function doGet(e) {
  setupSheets();
  return HtmlService.createHtmlOutputFromFile('Index')
    .setTitle('Medicine Tracker & AI Analyzer')
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL)
    .addMetaTag('viewport', 'width=device-width, initial-scale=1.0');
}

function setupSheets() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();

  var usersSheet = ss.getSheetByName('Users');
  if (!usersSheet) {
    usersSheet = ss.insertSheet('Users');
    usersSheet.appendRow(['Email', 'FamilyToken', 'LastLogin']);
    usersSheet.getRange('A1:C1').setFontWeight('bold');
  }

  var medsSheet = ss.getSheetByName('Medicines');
  if (!medsSheet) {
    medsSheet = ss.insertSheet('Medicines');
    medsSheet.appendRow([
      'MedID', 'FamilyToken', 'PatientName', 'MedicineName', 'Timing',
      'Dosage', 'Purpose', 'Doctor', 'StartDate', 'EndDate',
      'StripSize', 'LastEditedBy', 'Remarks', 'HistoryLog', 'AIBreakdown'
    ]);
    medsSheet.getRange('A1:O1').setFontWeight('bold');
  } else {
    var lastCol = Math.max(medsSheet.getLastColumn(), 1);
    var headers = medsSheet.getRange(1, 1, 1, lastCol).getValues()[0];
    if (headers.length < 14 || headers[13] !== 'HistoryLog') {
      medsSheet.getRange(1, 14).setValue('HistoryLog').setFontWeight('bold');
    }
    if (headers.length < 15 || headers[14] !== 'AIBreakdown') {
      medsSheet.getRange(1, 15).setValue('AIBreakdown').setFontWeight('bold');
    }
  }

  var patientsSheet = ss.getSheetByName('Patients');
  if (!patientsSheet) {
    patientsSheet = ss.insertSheet('Patients');
    patientsSheet.appendRow([
      'FamilyToken', 'PatientName', 'Age', 'Sex', 'Weight',
      'Conditions', 'SubstanceUse', 'PregnancyStatus'
    ]);
    patientsSheet.getRange('A1:H1').setFontWeight('bold');
  }

  // Dedicated Audit History sheet (preserves logs even after a medicine is deleted)
  var historySheet = ss.getSheetByName('History');
  if (!historySheet) {
    historySheet = ss.insertSheet('History');
    historySheet.appendRow([
      'Timestamp', 'FamilyToken', 'PatientName', 'MedicineName', 'Action', 'ChangedBy', 'Details'
    ]);
    historySheet.getRange('A1:G1').setFontWeight('bold');
  }
}

/* ==========================================================================
   AUDIT HISTORY HELPERS
   ========================================================================== */

function logHistory(familyToken, patientName, medicineName, action, changedBy, details) {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = ss.getSheetByName('History');
  if (!sheet) {
    setupSheets();
    sheet = ss.getSheetByName('History');
  }
  sheet.appendRow([
    new Date().toISOString(),
    familyToken || '',
    patientName || '',
    medicineName || '',
    action || '',
    changedBy || 'Unknown',
    details || ''
  ]);
}

function getFamilyHistory(familyToken) {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = ss.getSheetByName('History');
  if (!sheet) return [];
  var data = sheet.getDataRange().getValues();
  if (data.length < 2) return [];

  var logs = [];
  for (var i = data.length - 1; i >= 1; i--) {
    if (data[i][1] === familyToken) {
      var ts = data[i][0];
      if (Object.prototype.toString.call(ts) === '[object Date]') {
        ts = ts.toISOString();
      }
      logs.push({
        timestamp: ts ? ts.toString() : '',
        patientName: data[i][2] || '',
        medicineName: data[i][3] || '',
        action: data[i][4] || '',
        changedBy: data[i][5] || '',
        details: data[i][6] || ''
      });
      if (logs.length >= 250) break; // Cap at latest 250 entries for speed
    }
  }
  return logs;
}

/* ==========================================================================
   AUTHENTICATION & DATA LOADING
   ========================================================================== */

function authenticateAndLoad(email, providedToken) {
  try {
    setupSheets();
    var token = processUserLogin(email, providedToken);
    return {
      email: email.toString().trim(),
      familyToken: token,
      medicines: getMeds(token),
      patients: getPatientsList(token),
      profiles: getPatientProfiles(token),
      history: getFamilyHistory(token)
    };
  } catch (e) {
    throw new Error(e.message);
  }
}

function processUserLogin(email, providedToken) {
  if (!email) throw new Error('A valid email is required.');
  var cleanEmail = email.toString().trim();
  var sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName('Users');
  var data = sheet.getDataRange().getValues();
  var existingToken = null;
  var tokenExistsInSystem = false;

  if (providedToken) {
    providedToken = providedToken.toString().toUpperCase().trim();
    for (var i = 1; i < data.length; i++) {
      if (data[i][1] && data[i][1].toString().toUpperCase().trim() === providedToken) {
        tokenExistsInSystem = true;
        break;
      }
    }
  }

  for (var i = 1; i < data.length; i++) {
    if (data[i][0] && data[i][0].toString().toLowerCase().trim() === cleanEmail.toLowerCase()) {
      existingToken = data[i][1];
      sheet.getRange(i + 1, 3).setValue(new Date());
      if (providedToken && providedToken !== existingToken && tokenExistsInSystem) {
        sheet.getRange(i + 1, 2).setValue(providedToken);
        return providedToken;
      }
      return existingToken;
    }
  }

  if (providedToken && tokenExistsInSystem) {
    sheet.appendRow([cleanEmail, providedToken, new Date()]);
    return providedToken;
  } else if (providedToken && !tokenExistsInSystem) {
    throw new Error('The Family Code provided does not exist.');
  } else {
    var newToken = 'FAM-' + Utilities.getUuid().split('-')[0].toUpperCase();
    sheet.appendRow([cleanEmail, newToken, new Date()]);
    return newToken;
  }
}

function getMeds(familyToken) {
  var sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName('Medicines');
  var data = sheet.getDataRange().getValues();
  if (data.length < 2) return [];
  var headers = data[0];
  var meds = [];

  for (var i = 1; i < data.length; i++) {
    if (data[i][1] === familyToken) {
      var med = {};
      for (var j = 0; j < headers.length; j++) {
        var val = data[i][j];
        if (Object.prototype.toString.call(val) === '[object Date]') {
          val = Utilities.formatDate(val, Session.getScriptTimeZone(), 'yyyy-MM-dd');
        }
        med[headers[j]] = val !== undefined && val !== null ? val : '';
      }
      meds.push({ rowIdx: i + 1, data: med });
    }
  }
  return meds;
}

/* ==========================================================================
   MEDICINE CRUD
   ========================================================================== */

function formatCellForDiff(val) {
  if (val === null || val === undefined || val === '') return '(empty)';
  if (Object.prototype.toString.call(val) === '[object Date]') {
    return Utilities.formatDate(val, Session.getScriptTimeZone(), 'yyyy-MM-dd');
  }
  return val.toString().trim();
}

function saveMedicine(medData, familyToken, email) {
  var sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName('Medicines');
  var data = sheet.getDataRange().getValues();
  var timestamp = new Date();

  if (medData.MedID) {
    for (var i = 1; i < data.length; i++) {
      if (data[i][0] === medData.MedID && data[i][1] === familyToken) {
        var oldRow = data[i];
        var existingHistory = oldRow[13];
        var existingAIBreakdown = oldRow[14] || '';
        var newAIBreakdown = medData.hasOwnProperty('AIBreakdown') ? medData.AIBreakdown : existingAIBreakdown;

        // Build detailed field-by-field diff
        var fieldChecks = [
          { label: 'Patient', oldVal: oldRow[2], newVal: medData.PatientName },
          { label: 'Medicine', oldVal: oldRow[3], newVal: medData.MedicineName },
          { label: 'Timing', oldVal: oldRow[4], newVal: medData.Timing },
          { label: 'Dosage', oldVal: oldRow[5], newVal: medData.Dosage },
          { label: 'Purpose', oldVal: oldRow[6], newVal: medData.Purpose },
          { label: 'Doctor', oldVal: oldRow[7], newVal: medData.Doctor },
          { label: 'Start Date', oldVal: oldRow[8], newVal: medData.StartDate },
          { label: 'End Date', oldVal: oldRow[9], newVal: medData.EndDate },
          { label: 'Strip Size', oldVal: oldRow[10], newVal: medData.StripSize },
          { label: 'Remarks', oldVal: oldRow[12], newVal: medData.Remarks }
        ];

        var diffs = [];
        for (var f = 0; f < fieldChecks.length; f++) {
          var oStr = formatCellForDiff(fieldChecks[f].oldVal);
          var nStr = formatCellForDiff(fieldChecks[f].newVal);
          if (oStr !== nStr) {
            diffs.push(fieldChecks[f].label + ': ' + oStr + ' → ' + nStr);
          }
        }
        if (formatCellForDiff(existingAIBreakdown) !== formatCellForDiff(newAIBreakdown)) {
          diffs.push(newAIBreakdown ? 'AI Breakdown updated' : 'AI Breakdown cleared');
        }

        var changeSummary = diffs.length > 0 ? diffs.join(' | ') : 'Saved without field changes';

        var historyArr = [];
        try { historyArr = JSON.parse(existingHistory); } catch (e) { historyArr = []; }
        if (!Array.isArray(historyArr)) historyArr = [];
        historyArr.push({
          date: timestamp.toISOString(),
          user: email,
          action: 'Updated',
          changes: changeSummary
        });

        sheet.getRange(i + 1, 3, 1, 13).setValues([[
          medData.PatientName, medData.MedicineName, medData.Timing, medData.Dosage,
          medData.Purpose, medData.Doctor, medData.StartDate, medData.EndDate,
          medData.StripSize, email, medData.Remarks, JSON.stringify(historyArr), newAIBreakdown
        ]]);

        logHistory(familyToken, medData.PatientName, medData.MedicineName, 'Updated', email, changeSummary);
        return { success: true, message: 'Medicine updated successfully.' };
      }
    }
  } else {
    var newId = 'MED-' + Utilities.getUuid().split('-')[0].toUpperCase();
    var createSummary = 'Added ' + medData.MedicineName + ' (' + medData.Dosage + ', ' + medData.Timing + ')' +
      (medData.EndDate ? ' | Until: ' + medData.EndDate : '');
    var historyArr = [{
      date: timestamp.toISOString(),
      user: email,
      action: 'Created',
      changes: createSummary
    }];

    sheet.appendRow([
      newId, familyToken, medData.PatientName, medData.MedicineName, medData.Timing,
      medData.Dosage, medData.Purpose, medData.Doctor, medData.StartDate, medData.EndDate,
      medData.StripSize, email, medData.Remarks, JSON.stringify(historyArr), medData.AIBreakdown || ''
    ]);

    logHistory(familyToken, medData.PatientName, medData.MedicineName, 'Created', email, createSummary);
    return { success: true, message: 'Medicine added successfully.' };
  }
  throw new Error('Medicine not found or access denied.');
}

function saveMultipleMedicines(medsArray, familyToken, email) {
  var sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName('Medicines');
  var timestamp = new Date().toISOString();
  var newRows = [];

  for (var i = 0; i < medsArray.length; i++) {
    var med = medsArray[i];
    if (!med.MedicineName || !med.PatientName) continue;
    var newId = 'MED-' + Utilities.getUuid().split('-')[0].toUpperCase();
    var summary = 'Added via AI Prescription Scan (' + (med.Dosage || 'N/A') + ', ' + (med.Timing || 'N/A') + ')';
    var historyArr = [{
      date: timestamp,
      user: email,
      action: 'Created via AI Scan',
      changes: summary
    }];

    newRows.push([
      newId, familyToken, med.PatientName, med.MedicineName, med.Timing || '',
      med.Dosage || '', med.Purpose || '', med.Doctor || '', med.StartDate || '', med.EndDate || '',
      med.StripSize || '', email, med.Remarks || 'Extracted via AI Prescription Scan', JSON.stringify(historyArr), ''
    ]);

    logHistory(familyToken, med.PatientName, med.MedicineName, 'Created', email, summary);
  }

  if (newRows.length > 0) {
    sheet.getRange(sheet.getLastRow() + 1, 1, newRows.length, newRows[0].length).setValues(newRows);
  }
  return { success: true, count: newRows.length };
}

function saveAIBreakdown(medId, familyToken, aiText, email) {
  var sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName('Medicines');
  var data = sheet.getDataRange().getValues();
  for (var i = 1; i < data.length; i++) {
    if (data[i][0] === medId && data[i][1] === familyToken) {
      var patientName = data[i][2];
      var medName = data[i][3];
      sheet.getRange(i + 1, 15).setValue(aiText || '');
      var existingHistory = data[i][13];
      var historyArr = [];
      try { historyArr = JSON.parse(existingHistory); } catch (e) { historyArr = []; }
      if (!Array.isArray(historyArr)) historyArr = [];
      var actionLabel = aiText ? 'AI Breakdown Saved' : 'AI Breakdown Cleared';
      var detailText = aiText ? 'Saved/edited permanent AI medicine explanation' : 'Deleted AI medicine explanation';
      historyArr.push({
        date: new Date().toISOString(),
        user: email || 'User',
        action: actionLabel,
        changes: detailText
      });
      sheet.getRange(i + 1, 14).setValue(JSON.stringify(historyArr));

      logHistory(familyToken, patientName, medName, actionLabel, email || 'User', detailText);
      return { success: true, message: aiText ? 'AI Breakdown saved permanently.' : 'AI Breakdown cleared.' };
    }
  }
  throw new Error('Medicine not found.');
}

function deleteMedicine(medId, familyToken, email) {
  var sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName('Medicines');
  var data = sheet.getDataRange().getValues();
  for (var i = 1; i < data.length; i++) {
    if (data[i][0] === medId && data[i][1] === familyToken) {
      var patientName = data[i][2];
      var medName = data[i][3];
      var timing = data[i][4];
      var dosage = data[i][5];
      sheet.deleteRow(i + 1);

      logHistory(
        familyToken,
        patientName,
        medName,
        'Deleted',
        email || 'User',
        'Deleted medicine (' + dosage + ', ' + timing + ')'
      );
      return { success: true, message: 'Medicine deleted.' };
    }
  }
  throw new Error('Medicine not found.');
}

/* ==========================================================================
   PATIENT PROFILES
   ========================================================================== */

function getPatientsList(familyToken) {
  var meds = getMeds(familyToken);
  var patients = [];
  meds.forEach(function (m) {
    var pName = m.data.PatientName;
    if (pName && patients.indexOf(pName) === -1) patients.push(pName);
  });
  return patients.sort();
}

function getPatientProfiles(familyToken) {
  var sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName('Patients');
  var data = sheet.getDataRange().getValues();
  if (data.length < 2) return {};
  var headers = data[0];
  var profiles = {};
  for (var i = 1; i < data.length; i++) {
    if (data[i][0] === familyToken) {
      var profile = {};
      for (var j = 0; j < headers.length; j++) {
        var val = data[i][j];
        if (Object.prototype.toString.call(val) === '[object Date]') {
          val = val.toISOString();
        }
        profile[headers[j]] = val;
      }
      profiles[profile.PatientName] = profile;
    }
  }
  return profiles;
}

function savePatientProfile(profileData, familyToken) {
  var sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName('Patients');
  var data = sheet.getDataRange().getValues();
  for (var i = 1; i < data.length; i++) {
    if (data[i][0] === familyToken && data[i][1] === profileData.PatientName) {
      sheet.getRange(i + 1, 3, 1, 6).setValues([[
        profileData.Age, profileData.Sex, profileData.Weight,
        profileData.Conditions, profileData.SubstanceUse, profileData.PregnancyStatus
      ]]);
      return { success: true, message: 'Profile updated.' };
    }
  }
  sheet.appendRow([
    familyToken, profileData.PatientName, profileData.Age, profileData.Sex,
    profileData.Weight, profileData.Conditions, profileData.SubstanceUse, profileData.PregnancyStatus
  ]);
  return { success: true, message: 'Profile created.' };
}

/* ==========================================================================
   FAST & FUTURE-PROOF GEMINI MODEL DISCOVERY & WORKING-MODEL CACHE (V6)
   ========================================================================== */

function getGeminiKey() {
  var key = PropertiesService.getScriptProperties().getProperty('GEMINI_API_KEY');
  if (!key) throw new Error('GEMINI_API_KEY is not set in Apps Script Project Settings > Script Properties.');
  return key.trim();
}

function getRankedGeminiModels(apiKey, forceRefresh) {
  var cache = CacheService.getScriptCache();
  var cacheKey = 'RANKED_GEMINI_MODELS_V6';

  if (!forceRefresh) {
    var cached = cache.get(cacheKey);
    if (cached) {
      try {
        var parsed = JSON.parse(cached);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      } catch (e) {}
    }
  }

  var listUrl = 'https://generativelanguage.googleapis.com/v1beta/models?pageSize=100&key=' + encodeURIComponent(apiKey);
  var resp = UrlFetchApp.fetch(listUrl, { method: 'get', muteHttpExceptions: true });
  if (resp.getResponseCode() !== 200) {
    throw new Error('Could not fetch available AI models (HTTP ' + resp.getResponseCode() + ').');
  }

  var rawModels = JSON.parse(resp.getContentText()).models || [];
  var candidates = rawModels.filter(function (m) {
    if (!m.name || !m.supportedGenerationMethods) return false;
    if (m.supportedGenerationMethods.indexOf('generateContent') === -1) return false;
    var n = m.name.toLowerCase();
    if (n.indexOf('gemini') === -1) return false;
    if (n.indexOf('flash') === -1) return false;
    var excluded = ['embedding', 'aqa', 'imagen', 'veo', 'tts', 'audio', 'robotics', 'computer-use', 'image', 'thinking', 'exp', 'preview'];
    for (var i = 0; i < excluded.length; i++) {
      if (n.indexOf(excluded[i]) !== -1) return false;
    }
    return true;
  }).map(function (m) { return m.name; });

  var ranked = [];
  if (candidates.indexOf('models/gemini-3.5-flash-lite') !== -1) {
    ranked.push('models/gemini-3.5-flash-lite');
  }

  function scoreModel(name) {
    var n = name.toLowerCase();
    var score = 0;
    if (n.indexOf('flash-lite') !== -1) score += 200;
    var verMatch = n.match(/gemini-(\d+)(?:\.(\d+))?/);
    if (verMatch) {
      score += (parseInt(verMatch[1], 10) || 0) * 30 + (parseInt(verMatch[2], 10) || 0) * 5;
    }
    if (!/\d{3,4}$/.test(n)) score += 10;
    return score;
  }

  candidates.sort(function (a, b) { return scoreModel(b) - scoreModel(a); });
  for (var i = 0; i < candidates.length; i++) {
    if (ranked.indexOf(candidates[i]) === -1) {
      ranked.push(candidates[i]);
    }
  }

  if (ranked.length === 0) {
    ranked = ['models/gemini-3.5-flash-lite'];
  }

  ranked = ranked.slice(0, 4);
  try { cache.put(cacheKey, JSON.stringify(ranked), 21600); } catch (e) {}
  return ranked;
}

function callGeminiRobust(payload) {
  var apiKey = getGeminiKey();
  var cache = CacheService.getScriptCache();
  var workingKey = 'WORKING_GEMINI_MODEL_V6';
  var cachedWorking = cache.get(workingKey);

  var models = getRankedGeminiModels(apiKey, false);
  if (cachedWorking) {
    models = [cachedWorking].concat(models.filter(function (m) { return m !== cachedWorking; }));
  }

  var lastError = 'Unknown AI error.';

  for (var m = 0; m < models.length; m++) {
    var modelName = models[m];
    Logger.log('Trying: ' + modelName);

    var reqPayload = JSON.parse(JSON.stringify(payload));
    reqPayload.generationConfig = reqPayload.generationConfig || {};
    reqPayload.generationConfig.temperature = 0.3;
    reqPayload.generationConfig.maxOutputTokens = 1500;

    var url = 'https://generativelanguage.googleapis.com/v1beta/' + modelName + ':generateContent?key=' + encodeURIComponent(apiKey);
    var startTime = new Date().getTime();
    var response = UrlFetchApp.fetch(url, {
      method: 'post',
      contentType: 'application/json',
      payload: JSON.stringify(reqPayload),
      muteHttpExceptions: true
    });
    var elapsed = ((new Date().getTime() - startTime) / 1000).toFixed(1);
    var code = response.getResponseCode();
    Logger.log('Result: ' + modelName + ' | HTTP ' + code + ' | ' + elapsed + 's');

    if (code === 200) {
      try { cache.put(workingKey, modelName, 21600); } catch (e) {}
      var parsed = JSON.parse(response.getContentText());
      if (parsed.candidates && parsed.candidates.length > 0 && parsed.candidates[0].content && parsed.candidates[0].content.parts) {
        return parsed.candidates[0].content.parts[0].text;
      } else if (parsed.promptFeedback && parsed.promptFeedback.blockReason) {
        throw new Error('AI blocked the response: ' + parsed.promptFeedback.blockReason);
      }
      lastError = 'Empty response from ' + modelName;
      continue;
    }

    lastError = 'HTTP ' + code + ' (' + modelName + '): ' + response.getContentText();
    if (code === 401 || code === 403) {
      throw new Error('Invalid GEMINI_API_KEY. Please check Script Properties.');
    }
    if ((code === 404 || code === 503) && modelName === cachedWorking) {
      cache.remove(workingKey);
    }
  }

  throw new Error('AI request failed. ' + lastError);
}

function testAI() {
  var result = callGeminiRobust({
    contents: [{ parts: [{ text: 'Say hello in 5 words.' }] }]
  });
  Logger.log('Result: ' + result);
}

/* ==========================================================================
   AI FEATURES
   ========================================================================== */

function extractJsonFromText(text) {
  var cleaned = text.replace(/```json/gi, '').replace(/```/g, '').trim();
  var firstBracket = cleaned.indexOf('[');
  var lastBracket = cleaned.lastIndexOf(']');
  if (firstBracket !== -1 && lastBracket !== -1 && lastBracket > firstBracket) {
    cleaned = cleaned.substring(firstBracket, lastBracket + 1);
  }
  return JSON.parse(cleaned);
}

function aiExtractPrescription(base64Image, mimeType) {
  try {
    var base64Data = base64Image.indexOf(',') !== -1 ? base64Image.split(',')[1] : base64Image;
    var prompt =
      'You are an expert pharmacist reading a handwritten or printed medical prescription.\n' +
      'Extract ALL medicines listed in the image.\n' +
      'Return ONLY a valid JSON array of objects with exact keys: "MedicineName", "Dosage", "Timing", "Purpose", "Doctor".\n' +
      'For Timing, use simple formats like "1-0-1 (After Food)" or "Once daily at night" if visible.\n' +
      'If a field is not visible, leave it as an empty string "".\n' +
      'Do NOT include markdown fences or extra commentary. Return pure JSON only.';

    var payload = {
      contents: [{
        parts: [
          { text: prompt },
          { inline_data: { mime_type: mimeType || 'image/jpeg', data: base64Data } }
        ]
      }]
    };

    var textResponse = callGeminiRobust(payload);
    var parsed = extractJsonFromText(textResponse);
    if (!Array.isArray(parsed)) throw new Error('Could not parse medicine list from image.');
    return parsed;
  } catch (e) {
    throw new Error('Prescription scan failed: ' + e.message);
  }
}

function aiAnalyzeSingleMedicineAndSave(medId, familyToken, email) {
  try {
    var meds = getMeds(familyToken);
    var target = null;
    for (var i = 0; i < meds.length; i++) {
      if (meds[i].data.MedID === medId) {
        target = meds[i].data;
        break;
      }
    }
    if (!target) throw new Error('Medicine not found.');

    var prompt =
      'Explain the medicine "' + target.MedicineName + '" (Dosage: ' + (target.Dosage || 'Not specified') +
      ', Prescribed Purpose: ' + (target.Purpose || 'Not specified') + ') in clear, simple English for a patient or caregiver.\n' +
      'Keep it concise (under 75 words) using this exact plain-text format:\n' +
      'What it does: [1-2 clear sentences explaining how it works and what condition it treats]\n' +
      'Common side effects: [short comma-separated list of the most common side effects to watch for]\n' +
      'Do not use markdown headings or extra disclaimers.';

    var payload = { contents: [{ parts: [{ text: prompt }] }] };
    var aiText = callGeminiRobust(payload).trim();

    saveAIBreakdown(medId, familyToken, aiText, email);
    return { success: true, medId: medId, aiBreakdown: aiText };
  } catch (e) {
    throw new Error('AI analysis failed: ' + e.message);
  }
}

function aiMedBreakdown(familyToken, patientName, email) {
  try {
    var allMeds = getMeds(familyToken);
    var targetMeds = patientName
      ? allMeds.filter(function (m) { return m.data.PatientName === patientName; })
      : allMeds;

    if (targetMeds.length === 0) {
      throw new Error('No medicines found to analyze.');
    }

    var sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName('Medicines');
    var sheetData = sheet.getDataRange().getValues();
    var rowMap = {};
    for (var r = 1; r < sheetData.length; r++) {
      if (sheetData[r][1] === familyToken) {
        rowMap[sheetData[r][0]] = r + 1;
      }
    }

    var batchSize = 15;
    var updatedCount = 0;
    var timestamp = new Date().toISOString();

    for (var start = 0; start < targetMeds.length; start += batchSize) {
      var batch = targetMeds.slice(start, start + batchSize);
      var medListText = batch.map(function (m) {
        return '- MedID: "' + m.data.MedID + '" | Name: "' + m.data.MedicineName + '" | Dosage: "' + (m.data.Dosage || '') + '" | Purpose: "' + (m.data.Purpose || '') + '"';
      }).join('\n');

      var prompt =
        'You are a helpful clinical pharmacist. For each medicine below, write a clear, easy-to-read explanation in simple English.\n' +
        'For each medicine, format the "AIBreakdown" string concisely (under 70 words) as:\n' +
        'What it does: [1-2 simple sentences]\nCommon side effects: [short comma-separated list]\n\n' +
        'Return ONLY a valid JSON array of objects with exact keys: "MedID" and "AIBreakdown". No markdown code fences.\n\n' +
        'Medicines:\n' + medListText;

      var payload = { contents: [{ parts: [{ text: prompt }] }] };
      var textResponse = callGeminiRobust(payload);
      var results = extractJsonFromText(textResponse);

      if (Array.isArray(results)) {
        for (var k = 0; k < results.length; k++) {
          var item = results[k];
          var rowNum = rowMap[item.MedID];
          if (rowNum && item.AIBreakdown) {
            var pName = sheetData[rowNum - 1][2];
            var mName = sheetData[rowNum - 1][3];
            sheet.getRange(rowNum, 15).setValue(item.AIBreakdown.toString().trim());

            var existingHistory = sheetData[rowNum - 1][13];
            var historyArr = [];
            try { historyArr = JSON.parse(existingHistory); } catch (e) { historyArr = []; }
            if (!Array.isArray(historyArr)) historyArr = [];
            historyArr.push({
              date: timestamp,
              user: email || 'AI Assistant',
              action: 'AI Breakdown Generated',
              changes: 'Saved permanent AI medicine explanation & side effects'
            });
            sheet.getRange(rowNum, 14).setValue(JSON.stringify(historyArr));
            logHistory(familyToken, pName, mName, 'AI Breakdown Saved', email || 'AI Assistant', 'Generated permanent AI explanation');
            updatedCount++;
          }
        }
      }
    }

    return { success: true, updatedCount: updatedCount };
  } catch (e) {
    throw new Error('Bulk AI analysis failed: ' + e.message);
  }
}

function aiAnalyzePolypharmacy(patientName, familyToken) {
  try {
    var profiles = getPatientProfiles(familyToken);
    var profile = profiles[patientName];
    if (!profile) throw new Error('NO_PROFILE: Medical profile missing for this patient.');

    var allMeds = getMeds(familyToken);
    var patientMeds = allMeds.filter(function (m) { return m.data.PatientName === patientName; });
    if (patientMeds.length === 0) throw new Error('No active medicines found for this patient.');

    var medDetails = patientMeds.map(function (m) {
      return '- ' + m.data.MedicineName + ' (' + m.data.Dosage + ', ' + m.data.Timing + (m.data.Purpose ? ', Purpose: ' + m.data.Purpose : '') + ')';
    }).join('\n');

    var prompt =
      'You are an expert clinical pharmacist AI. Analyze the following patient profile and their current medications for polypharmacy risks.\n\n' +
      'Patient Profile:\n' +
      '- Age: ' + profile.Age + ', Sex: ' + profile.Sex + ', Weight: ' + profile.Weight + ' kg\n' +
      '- Known Conditions: ' + profile.Conditions + '\n' +
      '- Substance Use: ' + (profile.SubstanceUse || 'None reported') + '\n' +
      '- Pregnancy/Nursing: ' + (profile.PregnancyStatus || 'N/A') + '\n\n' +
      'Current Medications:\n' + medDetails + '\n\n' +
      'Provide a clear, empathetic, easy-to-read Markdown report with exactly these 4 sections:\n' +
      '### 1. Medication Overview\n' +
      '### 2. Potential Drug Interactions & Duplications\n' +
      '### 3. Side-Effect & Quality-of-Life Considerations\n' +
      '### 4. Practical Questions to Ask the Doctor';

    var payload = { contents: [{ parts: [{ text: prompt }] }] };
    return callGeminiRobust(payload);
  } catch (e) {
    throw new Error(e.message);
  }
}
