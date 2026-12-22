// Los estilos no se excluyen: aquí las chispas y el humo, que son muchos y todos iguales, van en el ECS,
// y la metralla, en objetos con método virtual. Es el mismo programa, y salen las mismas partículas.
#include <vector>
#include "arquitecturas.h"

void mezcla_crear(const partida *p, int cuantas, int barajados, uint32_t semilla) {
    static partida en_tablas[1 << 20], sueltas[1 << 20];
    int a = 0, b = 0;
    for (int i = 0; i < cuantas; ++i) {
        if (p[i].clase == METRALLA) sueltas[b++] = p[i];
        else en_tablas[a++] = p[i];
    }
    ecs_crear(en_tablas, a);
    objetos_crear(sueltas, b, barajados, semilla);
}

// region: fotograma
void mezcla_fotograma(float lado) {
    ecs_fotograma(lado);
    objetos_fotograma(lado);
}
// endregion

void mezcla_leer(partida *por_id) {
    ecs_leer(por_id);
    objetos_leer(por_id);
}

void mezcla_empujar(const partida *por_id) {
    ecs_empujar(por_id);
    objetos_empujar(por_id);
}
