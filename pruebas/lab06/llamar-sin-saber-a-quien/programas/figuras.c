/* La lista de figuras en C. Se compila una vez por variante:
 *   FAMILIA      0 solo forma · 1 forma y nombrado · 2 nombrado y forma
 *   OPERACIONES  de 1 a 4
 *   MODO         0 tabla · 1 función en el objeto · 2 una lista para cada tipo
 * Lee las figuras y unas preguntas («bloque desplazamiento bytes») y contesta con lo que hay en la memoria.
 */
#include <stddef.h>
#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <unistd.h>

#define SI_1(x) x
#if OPERACIONES > 1
#define SI_2(x) x
#else
#define SI_2(x)
#endif
#if OPERACIONES > 2
#define SI_3(x) x
#else
#define SI_3(x)
#endif
#if OPERACIONES > 3
#define SI_4(x) x
#else
#define SI_4(x)
#endif
#define CADA_OPERACION(X) SI_1(X(area)) SI_2(X(perimetro)) SI_3(X(nombre)) SI_4(X(dibujar))

#define PUNTERO(op) double (*op)(const void *);
struct operaciones { CADA_OPERACION(PUNTERO) };
struct operaciones_de_nombrado { long (*codigo)(const void *); };

#if MODO == 1
struct forma { CADA_OPERACION(PUNTERO) };
struct nombrado { long (*codigo)(const void *); long id; };
#else
struct forma { const struct operaciones *ops; };
struct nombrado { const struct operaciones_de_nombrado *ops; long id; };
#endif

#if FAMILIA == 0
#define PARTES struct forma f;
#elif FAMILIA == 1
#define PARTES struct forma f; struct nombrado n;
#else
#define PARTES struct nombrado n; struct forma f;
#endif

struct circulo { PARTES double r; };
struct rectangulo { PARTES double ancho, alto; };
struct triangulo { PARTES double base, altura; };

/* Recibe la dirección de la parte `forma` y sabe cuánto falta hasta el resto. */
#define ENTERO(tipo, p) ((const struct tipo *)((const char *)(p) - offsetof(struct tipo, f)))
#if MODO == 2
#define NO_INSERTAR
#else
#define NO_INSERTAR __attribute__((noinline))
#endif
NO_INSERTAR double area_circulo(const void *p) { const struct circulo *c = ENTERO(circulo, p); return 3.141592653589793 * c->r * c->r; }
NO_INSERTAR double area_rectangulo(const void *p) { const struct rectangulo *c = ENTERO(rectangulo, p); return c->ancho * c->alto; }
NO_INSERTAR double area_triangulo(const void *p) { const struct triangulo *c = ENTERO(triangulo, p); return c->base * c->altura / 2; }
#define OTRAS(tipo, k) \
  NO_INSERTAR double perimetro_##tipo(const void *p) { return *(const char *)p + 10 * k + 1; } \
  NO_INSERTAR double nombre_##tipo(const void *p) { return *(const char *)p + 10 * k + 2; } \
  NO_INSERTAR double dibujar_##tipo(const void *p) { return *(const char *)p + 10 * k + 3; }
OTRAS(circulo, 1) OTRAS(rectangulo, 2) OTRAS(triangulo, 3)
NO_INSERTAR long codigo_nombrado(const void *p) { return ((const struct nombrado *)p)->id; }

#define DE_CIRCULO(op) op##_circulo,
#define DE_RECTANGULO(op) op##_rectangulo,
#define DE_TRIANGULO(op) op##_triangulo,
#if MODO != 1
static const struct operaciones CIRCULO = { CADA_OPERACION(DE_CIRCULO) };
static const struct operaciones RECTANGULO = { CADA_OPERACION(DE_RECTANGULO) };
static const struct operaciones TRIANGULO = { CADA_OPERACION(DE_TRIANGULO) };
static const struct operaciones_de_nombrado NOMBRADO = { codigo_nombrado };
#define FORMA(MAYUS, DE) { &MAYUS }
#define NOMBRE { &NOMBRADO, numero }
#else
#define FORMA(MAYUS, DE) { CADA_OPERACION(DE) }
#define NOMBRE { codigo_nombrado, numero }
#endif

/* Los bucles que desensambla `desensamblar.ts`. */
#if MODO == 0
double sumar(struct forma *const *lista, size_t n) { double s = 0; for (size_t i = 0; i < n; i++) s += lista[i]->ops->area(lista[i]); return s; }
#elif MODO == 1
double sumar(struct forma *const *lista, size_t n) { double s = 0; for (size_t i = 0; i < n; i++) s += lista[i]->area(lista[i]); return s; }
#else
double sumar_circulos(struct circulo *const *lista, size_t n) { double s = 0; for (size_t i = 0; i < n; i++) s += area_circulo(&lista[i]->f); return s; }
double sumar_rectangulos(struct rectangulo *const *lista, size_t n) { double s = 0; for (size_t i = 0; i < n; i++) s += area_rectangulo(&lista[i]->f); return s; }
double sumar_triangulos(struct triangulo *const *lista, size_t n) { double s = 0; for (size_t i = 0; i < n; i++) s += area_triangulo(&lista[i]->f); return s; }
#endif

struct sitio { char nombre[40]; uintptr_t direccion; };
static struct sitio sitios[80];
static int cuantos;
static void apuntar(const char *nombre, const void *direccion) {
  strncpy(sitios[cuantos].nombre, nombre, 39);
  sitios[cuantos++].direccion = (uintptr_t)direccion;
}

static char entrada[1 << 16], salida[1 << 16];

int main(void) {
  for (ssize_t leido, total = 0; (leido = read(0, entrada + total, sizeof entrada - 1 - total)) > 0; total += leido);
  setvbuf(stdout, salida, _IOFBF, sizeof salida);
  char *cursor = entrada;
  int n = strtol(cursor, &cursor, 10);
  int tipo[32]; double a[32], b[32];
  for (int i = 0; i < n; i++) { tipo[i] = strtol(cursor, &cursor, 10); a[i] = strtod(cursor, &cursor); b[i] = strtod(cursor, &cursor); }

  void **lista[3] = { 0 }; int puestos[3] = { 0 };
#if MODO == 2
  static const char *LISTAS[] = { "lista-circulo", "lista-rectangulo", "lista-triangulo" };
  for (int i = 0; i < n; i++) if (!lista[tipo[i]]) {
    int suyos = 0; for (int j = 0; j < n; j++) suyos += tipo[j] == tipo[i];
    lista[tipo[i]] = malloc(suyos * sizeof(void *)); apuntar(LISTAS[tipo[i]], lista[tipo[i]]);
  }
#else
  lista[0] = malloc(n * sizeof(void *)); apuntar("lista", lista[0]);
#endif
  for (int i = 0; i < n; i++) {
    long numero = i + 1; char nombre[40]; void *objeto; struct forma *forma; (void)numero;
#if FAMILIA == 0
#define LLENAR(t, MAYUS, DE, ...) { struct t *o = malloc(sizeof *o); *o = (struct t){ .f = FORMA(MAYUS, DE), __VA_ARGS__ }; objeto = o; forma = &o->f; }
#else
#define LLENAR(t, MAYUS, DE, ...) { struct t *o = malloc(sizeof *o); *o = (struct t){ .f = FORMA(MAYUS, DE), .n = NOMBRE, __VA_ARGS__ }; objeto = o; forma = &o->f; }
#endif
    if (tipo[i] == 0) LLENAR(circulo, CIRCULO, DE_CIRCULO, .r = a[i])
    else if (tipo[i] == 1) LLENAR(rectangulo, RECTANGULO, DE_RECTANGULO, .ancho = a[i], .alto = b[i])
    else LLENAR(triangulo, TRIANGULO, DE_TRIANGULO, .base = a[i], .altura = b[i])
    snprintf(nombre, sizeof nombre, "objeto-%d", i + 1); apuntar(nombre, objeto);
#if MODO == 2
    lista[tipo[i]][puestos[tipo[i]]++] = objeto; (void)forma;
#else
    lista[0][puestos[0]++] = forma;
#endif
  }
#if MODO != 1
  apuntar("tabla-circulo", &CIRCULO); apuntar("tabla-rectangulo", &RECTANGULO); apuntar("tabla-triangulo", &TRIANGULO); apuntar("tabla-nombrado", &NOMBRADO);
#endif
#define APUNTAR_CIRCULO(op) apuntar("funcion-circulo-" #op, op##_circulo);
#define APUNTAR_RECTANGULO(op) apuntar("funcion-rectangulo-" #op, op##_rectangulo);
#define APUNTAR_TRIANGULO(op) apuntar("funcion-triangulo-" #op, op##_triangulo);
  CADA_OPERACION(APUNTAR_CIRCULO) CADA_OPERACION(APUNTAR_RECTANGULO) CADA_OPERACION(APUNTAR_TRIANGULO)
  apuntar("funcion-codigo", codigo_nombrado);

  for (int i = 0; i < cuantos; i++) printf("%s %lu\n", sitios[i].nombre, sitios[i].direccion);
  puts("-");
  char bloque[40]; long donde; int bytes, avance;
  while (sscanf(cursor, "%39s %ld %d%n", bloque, &donde, &bytes, &avance) == 3) {
    cursor += avance;
    uint64_t valor = 0;
    for (int i = 0; i < cuantos; i++) if (!strcmp(sitios[i].nombre, bloque)) memcpy(&valor, (char *)sitios[i].direccion + donde, bytes);
    printf("%lu\n", valor);
  }
}
