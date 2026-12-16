# Estratos

**Un libro vivo de sistemas de computación, del silicio a la GPU.**

Cada abstracción que usas a diario descansa sobre otra más antigua, y esa sobre otra, hasta llegar a unos interruptores. *Estratos* recorre esas capas en los dos sentidos: hacia arriba, siguiendo los problemas reales que obligaron a inventar cada mecanismo entre 1936 y 2026; y hacia abajo, abriendo una construcción moderna —una plantilla con conceptos, un `shared_ptr`, un *kernel* CUDA— hasta ver sus bytes, sus instrucciones y sus líneas de caché.

- **Ocho volúmenes** con C++ como lengua conductora, y ensamblador, C, Java, Python, Rust, TypeScript y CUDA cuando revelan una decisión de diseño.
- **Doce laboratorios** deterministas en los que se puede pausar, retroceder, comparar y predecir antes de ver el resultado.
- **Código comprobado**: los ejemplos se compilan y ejecutan; el libro muestra la salida real, el compilador y las opciones.
- **Fuentes primarias**: cada afirmación importante remite a una entrada verificada de un catálogo de 1.840 obras, y distingue norma, implementación, ABI, observación medida e ilustración.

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
