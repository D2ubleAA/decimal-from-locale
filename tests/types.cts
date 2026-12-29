import decimal = require('decimal-from-locale')

const result = decimal.parseScaled('1 234,50', 'fr-FR', 2)
if (result.ok) {
  const units: bigint = result.units
} else {
  const failure: decimal.DecimalError = result
}
