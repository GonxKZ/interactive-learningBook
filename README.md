# Estratos

Un libro de teoría sobre sistemas de computación, del transistor a la GPU y a los sistemas distribuidos. Se lee en el navegador y casi todo lo que explica se puede tocar.

Cada cosa que usas al programar se apoya en otra más antigua, y esa en otra, hasta llegar a unos interruptores. El libro recorre esas capas en los dos sentidos. Hacia arriba sigue los problemas que obligaron a inventar cada mecanismo, desde 1936 hasta 2026. Hacia abajo abre una construcción moderna (una plantilla con conceptos, un `shared_ptr`, un *kernel* de CUDA) hasta ver sus instrucciones, sus bytes y sus líneas de caché.

- Son ocho volúmenes. El lenguaje principal es C++, y aparecen ensamblador, C, Java, Python, Rust, TypeScript y CUDA cuando una comparación explica algo.
- Hay doce laboratorios en los que se avanza y se retrocede paso a paso, se comparan dos configuraciones y se apuesta antes de ver el resultado.
- Los ejemplos se compilan y se ejecutan. El libro enseña la salida que dieron, con el compilador y las opciones.
- Cada afirmación importante lleva su cita a una biblioteca de 1.840 obras, y se dice si es norma, implementación, ABI, observación medida o una simplificación.

## Arrancarlo

Necesitas Node 24 o posterior y pnpm (`corepack enable`).

```sh
pnpm install
pnpm dev        # desarrollo
```

El libro se construye y funciona completo desde este repositorio. Si además tienes en disco la biblioteca primaria, los documentos se abren directamente desde el lector: el proyecto la busca en los directorios superiores o en la variable `BIBLIOTECA_RAIZ`, siempre en modo solo lectura.

> La biblioteca **no** está en este repositorio. Contiene obras de terceros cuya licencia permite leerlas, no redistribuirlas. Aquí solo hay metadatos y enlaces a la ubicación oficial de cada una. Véase el [ADR 0003](docs/adr/0003-biblioteca-externa-e-instantanea.md).

## Cómo está construido

| Documento | Para qué |
|---|---|
| [Decisiones de arquitectura](docs/adr/README.md) | Qué se decidió, qué alternativas había y qué cuesta |
| [Cómo contribuir](CONTRIBUTING.md) | Ramas, commits, PR, revisión y pruebas |
| [Estado del proyecto](ESTADO_WEB.md) | Qué está terminado y comprobado, y qué no |

## Licencia

El código y los textos originales se publican bajo [licencia MIT](LICENSE). Las obras citadas conservan la suya, que el lector muestra junto a cada referencia.
