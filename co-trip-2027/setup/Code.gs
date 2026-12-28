/**
 * Fogerty CO trip: saves each person's plan, so all four phones see the same ones.
 * Free Google Apps Script web app. Steps are in SETUP.md next to this file.
 *
 * Needs one script property, GROUP_CODE. It never goes in the public repository.
 * Plans are kept in this script's own properties, one per person. No Sheet is needed.
 */
var PEOPLE = ['Casey', 'Kenny', 'Cade', 'Kevin'];
var MAX_LENGTH = 8000; // Google allows 9 KB for each saved value.

function doGet() {
  return reply_({ ok: true, message: 'The trip planner script is running.' });
}

function doPost(e) {
  try {
    var body = JSON.parse(e.postData.contents);
    var props = PropertiesService.getScriptProperties();
    var code = props.getProperty('GROUP_CODE');
    if (!code) return reply_({ ok: false, error: 'setup' });
    if (String(body.code || '').trim().toLowerCase() !== code.trim().toLowerCase()) {
      Utilities.sleep(1000); // Slows down guessing.
      return reply_({ ok: false, error: 'code' });
    }
    if (body.action === 'save') {
      if (PEOPLE.indexOf(body.person) < 0) return reply_({ ok: false, error: 'person' });
      if (!body.plan || typeof body.plan !== 'object' || Array.isArray(body.plan)) return reply_({ ok: false, error: 'plan' });
      var text = JSON.stringify(body.plan);
      if (Utilities.newBlob(text).getBytes().length > MAX_LENGTH) return reply_({ ok: false, error: 'size' });
      props.setProperty('plan_' + body.person, text);
    } else if (body.action !== 'load') {
      return reply_({ ok: false, error: 'action' });
    }
    var all = props.getProperties();
    var plans = {};
    PEOPLE.forEach(function (person) {
      var saved = all['plan_' + person];
      plans[person] = saved ? JSON.parse(saved) : null;
    });
    return reply_({ ok: true, plans: plans });
  } catch (err) {
    console.error(err);
    return reply_({ ok: false, error: 'server' });
  }
}

function reply_(data) {
  return ContentService.createTextOutput(JSON.stringify(data)).setMimeType(ContentService.MimeType.JSON);
}
