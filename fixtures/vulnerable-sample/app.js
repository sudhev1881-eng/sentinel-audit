// Intentionally vulnerable sample for Sentinel Audit testing
// Use a generic fake key (not sk_live_*) so GitHub push protection does not block the repo
const apiKey = "api_key=FAKE_TEST_KEY_FOR_SCANNER_DEMO_ONLY_12345";
const jwtSecret = "jwt_secret=FAKE_JWT_SIGNING_SECRET_FOR_TESTS";

function handler(req, res) {
  const id = req.query.id;
  db.query(`SELECT * FROM users WHERE id = ${id}`);
  document.getElementById("out").innerHTML = req.body.html;
  eval(req.body.code);
  res.redirect(req.query.url);
}

module.exports = { handler, apiKey, jwtSecret };
