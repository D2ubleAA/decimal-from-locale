# decimal-from-locale

[![Versión](https://img.shields.io/npm/v/decimal-from-locale.svg?label=version&color=2563eb)](https://www.npmjs.com/package/decimal-from-locale)
[![Descargas mensuales en npm](https://img.shields.io/npm/dm/decimal-from-locale.svg?label=downloads&color=0f766e)](https://www.npmjs.com/package/decimal-from-locale)
[![Pruebas](https://img.shields.io/github/actions/workflow/status/D2ubleAA/decimal-from-locale/test.yml?branch=main&label=tests)](https://github.com/D2ubleAA/decimal-from-locale/actions/workflows/test.yml)
[![Licencia ISC](https://img.shields.io/npm/l/decimal-from-locale.svg?label=license&color=6554c0)](https://github.com/D2ubleAA/decimal-from-locale/blob/main/LICENSE)

Convierte el texto de un formulario o una celda CSV en una **cadena decimal exacta** para JSON. Conserva los céntimos, los ceros finales y el cero negativo. Si la entrada es incorrecta, indica dónde revisarla.

**[Probar la demo interactiva](https://d2ubleaa.github.io/decimal-from-locale/#es)** · [English](https://github.com/D2ubleAA/decimal-from-locale#readme) · [npm](https://www.npmjs.com/package/decimal-from-locale) · Cero dependencias · Tipos para TypeScript · Navegador y Node.js

[![Abre la demo para ver cómo decimal-from-locale conserva un céntimo de diferencia entre dos importes que Number redondea al mismo valor.](https://d2ubleaa.github.io/decimal-from-locale/demo-es.png)](https://d2ubleaa.github.io/decimal-from-locale/#es)

```sh
npm install decimal-from-locale
```

```js
import { parseDecimal, parseScaled } from 'decimal-from-locale'

const price = parseDecimal('1.234,50', 'es-ES')
// { ok: true, value: '1234.50', sign: 1, scale: 2 }
if (price.ok) console.log(JSON.stringify({ importe: price.value }))

const cents = parseScaled('9.007.199.254.740.993,01', 'es-ES', 2)
// { ok: true, units: 900719925474099301n, scale: 2 }

const bad = parseDecimal('12.34,56', 'es-ES')
// { ok: false, code: 'INVALID_GROUPING', index: 2 }
```

| Texto en España | Valor exacto | Tras aplicar `Number(value)` |
|---|---|---|
| `9.007.199.254.740.993,01` | `"9007199254740993.01"` | `9007199254740994` |
| `9.007.199.254.740.993,02` | `"9007199254740993.02"` | `9007199254740994` |

Conserva el campo original como texto. Si una hoja de cálculo o un lector de CSV o JSON ya redondeó la cantidad, las cifras perdidas son irrecuperables.

## Elegir el formato de origen

Cada llamada exige el formato **del dato**. Por ejemplo, `1,234` significa `"1.234"` en España y `"1234"` en Estados Unidos. Si lo desconoces, pide que se especifique primero.

| Formato | Ejemplos válidos | Decimal | Miles |
|---|---|---|---|
| `es-ES`, `de-DE` | `1.234,50`, `1234,50` | coma | punto |
| `en-US` | `1,234.50`, `1234.50` | punto | coma |
| `en-IN` | `12,34,567.80`, `1234567.80` | punto | coma |
| `fr-FR` | `1 234,50`, `1234,50` | coma | espacio |
| `{ decimal: '.' }` | `1234.50` | punto | prohibidos |
| `{ decimal: '.', group: '’' }` | `1’234.50` | punto | carácter exacto |

- La agrupación es opcional. En `en-IN`, el último grupo tiene tres cifras, los intermedios dos y el primero una o dos. En los demás formatos, el primer grupo tiene de una a tres cifras y los restantes tres.
- El formato francés admite espacio común, de no separación, fino o estrecho de no separación (U+0020, U+00A0, U+2009 y U+202F). Solo se admite una clase de espacio entre grupos. Cualquiera de los cuatro puede rodear el campo en todos los formatos.
- Con separadores explícitos, `decimal` puede ser `.` o `,`. El valor de `group` puede ser el otro separador, uno de los cuatro espacios, `'` o `’`. Omite `group` para **prohibir la agrupación** en un formulario donde una coma mal puesta pueda multiplicar la cantidad por mil.
- Se aceptan cifras del 0 al 9 y un signo inicial opcional `+`, `-` o `−`. Escribe al menos una cifra a cada lado del separador decimal. Se rechazan símbolos de moneda, porcentajes, exponentes, saltos de línea y valores incompletos como `1,`.

## Elegir la salida

**`parseDecimal(texto, formato)`** devuelve `{ ok: true, value, sign, scale }`. Usa el punto decimal y elimina los ceros iniciales de la parte entera y el signo positivo. Conserva el signo negativo y todos los decimales, incluso en `"-0.00"`. El signo es `1` o `-1`. La escala cuenta las cifras decimales de la entrada. El resultado se puede enviar por JSON.

**`parseScaled(texto, formato, escala)`** devuelve `{ ok: true, units, scale }`. El campo `units` es un `bigint` con signo a la escala solicitada. Solo añade o descarta ceros. Si se perdería una cifra significativa, devuelve un error.

```js
parseScaled('12,3',   'de-DE', 2) // { ok: true, units: 1230n, scale: 2 }
parseScaled('12,300', 'de-DE', 2) // { ok: true, units: 1230n, scale: 2 }
parseScaled('12,305', 'de-DE', 2) // { ok: false, code: 'INEXACT_SCALE', index: 5 }
```

BigInt tiene un único cero. Para enviar unidades por JSON, usa `units.toString()`. Si el campo admite como máximo dos decimales escritos, incluidos los ceros, comprueba `scale` tras una lectura correcta con `parseDecimal`.

## Señalar el error

Un texto inválido devuelve `{ ok: false, code, index }`. El índice cuenta unidades UTF-16 desde cero sobre la entrada original, incluidos los espacios iniciales. Puede indicar dónde insertar una cifra al final.

```js
// Usa <input type="text" inputmode="decimal">. Valida al enviar o salir del campo.
const result = parseDecimal(field.value, 'fr-FR')
if (!result.ok) {
  field.focus()
  field.setSelectionRange(result.index, result.index + 1)
}
```

| Código | Posición |
|---|---|
| `EMPTY` | Inicio de un campo vacío o con solo espacios |
| `MISSING_INTEGER`, `MISSING_FRACTION` | Donde falta una cifra |
| `INVALID_CHARACTER` | Carácter no admitido o signo fuera de lugar |
| `INVALID_GROUPING` | Separador mal colocado o comienzo de un grupo incorrecto |
| `MULTIPLE_DECIMALS` | Segundo separador decimal |
| `INEXACT_SCALE` | Primera cifra distinta de cero que se perdería |
| `TOO_LONG` | Primera unidad que rebasa el límite de 10.000 unidades UTF-16 |

Una entrada que no sea texto o un formato inválido lanzan `TypeError`. Una escala de destino que no sea un entero entre 0 y 10.000 lanza `RangeError`.

## Integración

Desactiva la conversión automática de tipos en el lector de CSV. Pasa cada celda decodificada directamente al analizador y conserva su fila junto al resultado.

```js
const importes = filas.map(({ importe }, fila) => ({ fila, ...parseDecimal(importe, 'es-ES') }))
```

Un módulo ES síncrono para navegadores modernos (ES2022) y Node `^20.19.0 || >=22.12.0`. Esas versiones también admiten `const { parseDecimal } = require('decimal-from-locale')`. Node 22.12 muestra un aviso experimental al usar [require(esm)](https://nodejs.org/api/modules.html#loading-ecmascript-modules-using-require). Sin compilación, scripts de instalación ni datos externos de regiones.

La aplicación se ocupa de los cálculos, las divisas, las máscaras de edición y la separación de columnas CSV.

Desde el repositorio, `npm test` ejecuta las pruebas. Con `npm run demo` puedes importar una columna de ejemplo, generar el formulario sin conexión en `artifacts/demo.html` y actualizar la copia de GitHub Pages en `docs/index.html`. Ambas tareas funcionan sin instalar nada.

ISC © AlexGF

---

Si te ha ayudado a cuadrar hasta el último céntimo, puedes invitarme a un café. ☕

[![Apoya a Alex en GitHub Sponsors](https://raw.githubusercontent.com/D2ubleAA/D2ubleAA/main/assets/sponsor-es.svg)](https://github.com/sponsors/D2ubleAA)
