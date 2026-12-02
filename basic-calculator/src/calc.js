// Basic calculator math engine. Plain ES module, no dependencies.
// Contract (docs/PLAN.md): createCalculator() -> { press(key), display(), operator() }

const MAX_CHARS = 12;
const OPERATORS = ['+', '-', '*', '/'];

// Round away float noise (0.1 + 0.2 -> 0.3) by keeping 12 significant digits.
function clean(n) {
  return parseFloat(n.toPrecision(MAX_CHARS));
}

function stripZeros(s) {
  return s.includes('.') ? s.replace(/\.?0+$/, '') : s;
}

// Turn a number into a string that fits MAX_CHARS characters.
export function formatNumber(n) {
  if (!Number.isFinite(n)) return 'Error';
  n = clean(n);
  if (Object.is(n, -0)) n = 0;
  const plain = String(n);
  if (plain.length <= MAX_CHARS && !plain.includes('e')) return plain;

  const abs = Math.abs(n);
  if (abs < 1e12 && abs >= 1e-6) {
    const intDigits = String(Math.floor(abs)).length;
    const decimals = Math.max(0, MAX_CHARS - intDigits - (n < 0 ? 1 : 0) - 1);
    const fixed = stripZeros(n.toFixed(decimals));
    // Rounding or a minus sign can still push it past the limit; then use exponent form.
    if (fixed.length <= MAX_CHARS) return fixed;
  }
  for (let d = MAX_CHARS; d >= 0; d--) {
    const [mant, exp] = n.toExponential(d).split('e');
    const s = stripZeros(mant) + 'e' + exp;
    if (s.length <= MAX_CHARS) return s;
  }
  return 'Error';
}

function compute(a, op, b) {
  switch (op) {
    case '+': return a + b;
    case '-': return a - b;
    case '*': return a * b;
    case '/': return b === 0 ? NaN : a / b;
  }
  return b;
}

export function createCalculator() {
  let entry = '0';      // what the screen shows
  let stored = null;    // left-hand number waiting for an operator
  let op = null;        // pending operator
  let fresh = true;     // next digit starts a new number
  let error = false;
  let lastOp = null;    // remembered for repeated '='
  let lastRhs = null;

  function reset() {
    entry = '0'; stored = null; op = null; fresh = true; error = false;
    lastOp = null; lastRhs = null;
  }

  function setResult(n) {
    const s = formatNumber(n);
    if (s === 'Error') { reset(); error = true; entry = 'Error'; return false; }
    entry = s;
    return true;
  }

  function digitCount(s) {
    return s.replace(/[-.]/g, '').length;
  }

  function press(key) {
    key = String(key);
    if (error) {
      // After Error, any key starts fresh; only digits and '.' carry through.
      reset();
      if (!/^[0-9.]$/.test(key)) return;
    }

    if (/^[0-9]$/.test(key)) {
      if (fresh) { entry = key; fresh = false; }
      else if (entry === '0') entry = key;
      else if (entry === '-0') entry = '-' + key;
      else if (digitCount(entry) < MAX_CHARS - 1) entry += key;
      return;
    }

    if (key === '.') {
      if (fresh) { entry = '0.'; fresh = false; }
      else if (!entry.includes('.')) entry += '.';
      return;
    }

    if (OPERATORS.includes(key)) {
      if (op !== null && !fresh) {
        if (!setResult(compute(stored, op, parseFloat(entry)))) return;
        stored = parseFloat(entry);
      } else if (op === null) {
        stored = parseFloat(entry);
      }
      op = key;
      fresh = true;
      lastOp = null; lastRhs = null;
      return;
    }

    if (key === '=') {
      if (op === null) {
        // Repeated '=' repeats the last operation: 5 + 3 = = gives 11.
        if (lastOp !== null && !setResult(compute(parseFloat(entry), lastOp, lastRhs))) return;
        fresh = true;
        return;
      }
      // '5 + =' uses the left number again, giving 10.
      const rhs = fresh ? stored : parseFloat(entry);
      const usedOp = op;
      if (!setResult(compute(stored, op, rhs))) return;
      lastOp = usedOp; lastRhs = rhs;
      stored = null; op = null; fresh = true;
      return;
    }

    if (key === 'C') { reset(); return; }

    if (key === 'back') {
      if (fresh) return;
      entry = entry.slice(0, -1);
      if (entry === '' || entry === '-') { entry = '0'; }
      return;
    }
    // Unknown keys are ignored.
  }

  return {
    press,
    display: () => entry,
    operator: () => op,
  };
}
