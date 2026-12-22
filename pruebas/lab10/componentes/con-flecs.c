// Le da a Flecs las órdenes de cada caso y, después de cada una, escribe en qué tabla y en qué fila ha
// dejado a cada entidad, y cuánto ha copiado hasta entonces. Los casos vienen escritos igual que para con-entt.cpp.
#include <stdint.h>
#include <stdio.h>
#include <string.h>
#include "flecs.h"

enum { COMPONENTES = 5, INDICES = 256 };
static const ecs_size_t BYTES[COMPONENTES] = {8, 8, 4, 16, 4};

typedef struct {
    const ecs_table_t *tabla; // NULL si la entidad no está viva
    int fila;
    int tiene;
} sitio;

typedef struct {
    ecs_world_t *mundo;
    ecs_entity_t componente[COMPONENTES];
    ecs_entity_t por_indice[INDICES];
    uint32_t primera; // el identificador de la primera entidad del caso
    int usados;
    ecs_query_t *consulta;
    uint32_t escritos;
    sitio antes[INDICES];
    long copias, bytes;
} caso;

static void poner(caso *c, ecs_entity_t e, int cual) {
    uint32_t dato[4] = {c->escritos++};
    ecs_set_id(c->mundo, e, c->componente[cual], (size_t)BYTES[cual], dato);
}

static void crear(caso *c, int mascara) {
    ecs_id_t suyos[COMPONENTES] = {0};
    int cuantos = 0;
    for (int cual = 0; cual < COMPONENTES; ++cual)
        if (mascara >> cual & 1) suyos[cuantos++] = c->componente[cual];
    // Nace ya en su tabla, sin pasar antes por las de menos componentes.
    ecs_table_t *tabla = cuantos == 0 ? NULL : ecs_table_find(c->mundo, suyos, cuantos);
    const ecs_entity_t e = tabla == NULL ? ecs_new(c->mundo) : ecs_new_w_table(c->mundo, tabla);
    if (c->usados == 0) c->primera = (uint32_t)e;
    const uint32_t indice = (uint32_t)e - c->primera;
    if (indice >= INDICES) return;
    c->por_indice[indice] = e;
    if ((int)indice >= c->usados) c->usados = (int)indice + 1;
    for (int cual = 0; cual < COMPONENTES; ++cual)
        if (mascara >> cual & 1) poner(c, e, cual);
}

static sitio donde_esta(const caso *c, int indice) {
    const ecs_entity_t e = c->por_indice[indice];
    if (!ecs_is_alive(c->mundo, e)) return (sitio){0};
    sitio suyo = {.tabla = ecs_get_table(c->mundo, e)};
    for (const ecs_entity_t *filas = ecs_table_entities(suyo.tabla); filas[suyo.fila] != e;) ++suyo.fila;
    for (int cual = 0; cual < COMPONENTES; ++cual)
        if (ecs_has_id(c->mundo, e, c->componente[cual])) suyo.tiene |= 1 << cual;
    return suyo;
}

// Una fila que ha cambiado de tabla o de lugar se ha copiado: todo lo que tenía antes y sigue teniendo.
static void contar_copias(caso *c) {
    for (int indice = 0; indice < c->usados; ++indice) {
        const sitio antes = c->antes[indice], ahora = c->antes[indice] = donde_esta(c, indice);
        if (!antes.tabla || !ahora.tabla || (antes.tabla == ahora.tabla && antes.fila == ahora.fila)) continue;
        for (int cual = 0; cual < COMPONENTES; ++cual)
            if (antes.tiene & ahora.tiene & 1 << cual) ++c->copias, c->bytes += BYTES[cual];
    }
}

static void contar(const caso *c) {
    for (int indice = 0; indice < c->usados; ++indice) {
        const ecs_entity_t e = c->por_indice[indice];
        if (!ecs_is_alive(c->mundo, e)) {
            printf("%d nadie\n", indice);
            continue;
        }
        printf("%d:%u [", indice, (unsigned)ECS_GENERATION(e));
        for (int cual = 0; cual < COMPONENTES; ++cual) {
            const uint32_t *dato = ecs_get_id(c->mundo, e, c->componente[cual]);
            if (dato) printf(" %d=%u", cual, *dato);
        }
        // Quién va delante en su tabla, para no depender de lo que Flecs guarde en ella por su cuenta.
        const ecs_entity_t *filas = ecs_table_entities(ecs_get_table(c->mundo, e));
        int delante = 0;
        for (int k = 0; filas[k] != e; ++k) delante += (uint32_t)filas[k] >= c->primera;
        printf(" ] %d\n", delante);
    }
    printf("consulta");
    ecs_iter_t it = ecs_query_iter(c->mundo, c->consulta);
    while (ecs_query_next(&it))
        for (int k = 0; k < it.count; ++k) printf(" %u", (uint32_t)it.entities[k] - c->primera);
    printf("\ncopiado %ld %ld\n", c->copias, c->bytes);
}

static void empezar(caso *c, int mascara) {
    memset(c, 0, sizeof *c);
    c->mundo = ecs_mini();
    static const char *const NOMBRES[COMPONENTES] = {"posicion", "velocidad", "vida", "dibujo", "veneno"};
    for (int cual = 0; cual < COMPONENTES; ++cual)
        c->componente[cual] = ecs_component_init(c->mundo, &(ecs_component_desc_t){
            .entity = ecs_entity_init(c->mundo, &(ecs_entity_desc_t){.name = NOMBRES[cual]}),
            .type = {.size = BYTES[cual], .alignment = 4},
        });
    ecs_query_desc_t pide = {.cache_kind = EcsQueryCacheAll};
    int terminos = 0;
    for (int cual = 0; cual < COMPONENTES; ++cual)
        if (mascara >> cual & 1) pide.terms[terminos++].id = c->componente[cual];
    c->consulta = ecs_query_init(c->mundo, &pide);
}

int main(void) {
    static caso c;
    char orden;
    int uno, otro;
    for (char linea[64]; fgets(linea, sizeof linea, stdin);) {
        uno = otro = 0;
        if (sscanf(linea, "%c %d %d", &orden, &uno, &otro) < 2) return 1;
        if (orden == 'C') {
            if (c.mundo) { puts("fin"); ecs_query_fini(c.consulta); ecs_fini(c.mundo); }
            empezar(&c, otro);
            continue;
        }
        if (orden == '+') poner(&c, c.por_indice[uno], otro);
        if (orden == '-') ecs_remove_id(c.mundo, c.por_indice[uno], c.componente[otro]);
        if (orden == 'n') crear(&c, uno);
        if (orden == 'd') ecs_delete(c.mundo, c.por_indice[uno]);
        contar_copias(&c);
        contar(&c);
    }
    puts("fin");
}
