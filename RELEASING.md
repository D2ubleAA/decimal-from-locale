# Cómo preparar una versión

El paquete se publica desde un archivo `.tgz` revisado. El flujo de GitHub Actions solo ejecuta comprobaciones. No se necesitan credenciales para las pruebas locales.

## Desarrollo

Se puede trabajar directamente sobre `index.js` y `index.d.ts`. No hay compilación. El único módulo que se ejecuta en el navegador es el mismo que se instala en Node. Las pruebas, el empaquetado y la demo utilizan Node y npm.

```sh
npm ci --offline --ignore-scripts
npm test
npm run demo
npm run benchmark
```

La demo importa seis campos y genera `artifacts/demo.html` y `docs/index.html` a partir de `examples/form.html` e `index.js`. Incluye los cambios de `docs/index.html` en la revisión para que GitHub Pages publique la copia actualizada desde `main`. Revisa [la demo en inglés](https://d2ubleaa.github.io/decimal-from-locale/) y [en español](https://d2ubleaa.github.io/decimal-from-locale/#es), el cambio de `1,234` entre España y EE. UU., el cero negativo, el espacio fino y la selección del separador en «Grupo inválido». La medición de rendimiento es informativa.

Si cambia la interfaz, actualiza las capturas `docs/demo-en.png` y `docs/demo-es.png` con el ejemplo inicial de cada idioma. Los README las cargan desde GitHub Pages. Comprueba que cada imagen abra la demo en su idioma.

La [integración continua](./.github/workflows/test.yml) también comprueba los tipos. Para repetir solo esa comprobación puedes usar un compilador instalado aparte con `tsc -p .`, o pedir a npm que lo descargue en su caché. El compilador es una herramienta externa de verificación.

```sh
npm exec --yes --package=typescript@7.1.2 -- tsc -p .
```

Si cambia una regla de aceptación, documenta al menos un ejemplo aceptado y otro rechazado. Un cambio de significado para un valor ya válido merece especial atención. Actualiza los tipos, ambas guías y el historial de cambios.

## Preparación en npm

1. Revisa versión, titular de la licencia ISC, autor y nombre. Si ya hay un repositorio público, añade sus direcciones reales a `repository`, `homepage` y `bugs` y comprueba el enlace a la guía española desde npm.
2. Comprueba la cuenta activa y consulta el nombre exacto en el registro público. En el primer lanzamiento, un error **E404** indica que no se ha encontrado el paquete. No reserva el nombre ni garantiza que npm lo admita. En versiones posteriores comprueba el propietario y elige una versión nueva.

```sh
npm whoami --registry=https://registry.npmjs.org/
npm view decimal-from-locale name version maintainers --registry=https://registry.npmjs.org/
npm run release:check
```

3. La comprobación genera el archivo en `artifacts/`, valida sus seis ficheros, lo instala sin conexión en un consumidor temporal y ejecuta los ejemplos en inglés y español. Comprueba la API con `import` y `require()`, el árbol de dependencias y la integridad del contenido JavaScript. Después ejecuta [npm publish --dry-run](https://docs.npmjs.com/cli/v11/commands/npm-publish/#dry-run) sobre ese archivo. Conserva el valor `sha512-…` que imprime.
4. Comprueba el acceso de publicación y la autenticación de la cuenta según la [guía de npm para paquetes sin ámbito](https://docs.npmjs.com/creating-and-publishing-unscoped-public-packages/). La simulación no comprueba el segundo factor. Evita guardar credenciales en el repositorio. La opción de publicación por etapas puede crear una versión pública provisional si el paquete es nuevo.

## Publicación real

Este paso es público. Usa el archivo comprobado, con la versión correspondiente. Vuelve a empaquetar y comprobar si modificas algo. npm no permite reutilizar una combinación de nombre y versión ya publicada.

```sh
npm publish ./artifacts/decimal-from-locale-0.2.0.tgz --access public --tag latest --registry=https://registry.npmjs.org/
```

Verifica el resultado en el registro. Compara `dist.integrity` con el valor anterior. Prueba la instalación desde npm en otro directorio vacío y guarda la revisión del código que corresponde a la versión publicada.

```sh
npm view decimal-from-locale@0.2.0 version dist.integrity dependencies --registry=https://registry.npmjs.org/
npm view decimal-from-locale dist-tags --registry=https://registry.npmjs.org/
```
