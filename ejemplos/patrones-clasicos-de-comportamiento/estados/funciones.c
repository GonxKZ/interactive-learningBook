// Cada estado es una función. La máquina solo guarda a cuál le toca.
#include <stdio.h>

typedef enum { PULSA, MUEVE, SUELTA, ESCAPE } Suceso;
typedef struct Raton Raton;

// region: tipos
typedef struct Paso Paso;
typedef Paso Estado(Raton *, Suceso);  // todas con la misma firma
struct Paso {
    enum { HECHO, CAMBIA, SUBE } que;
    Estado *a;  // el estado nuevo, o el que lo contiene
};
struct Raton {
    Estado *ahora;
    int puntos;
};
// endregion

// region: estados
Estado quieto, a_medias, apretado, trazando;

Paso quieto(Raton *r, Suceso s) {
    if (s != PULSA) return (Paso){HECHO, 0};
    r->puntos = 1;
    return (Paso){CAMBIA, apretado};
}

Paso a_medias(Raton *r, Suceso s) {  // contiene a los dos que siguen
    if (s == ESCAPE) r->puntos = 0;
    if (s == ESCAPE || s == SUELTA) return (Paso){CAMBIA, quieto};
    return (Paso){HECHO, 0};
}

Paso apretado(Raton *r, Suceso s) {
    if (s != MUEVE) return (Paso){SUBE, a_medias};
    ++r->puntos;
    return (Paso){CAMBIA, trazando};
}

Paso trazando(Raton *r, Suceso s) {
    if (s != MUEVE) return (Paso){SUBE, a_medias};
    ++r->puntos;
    return (Paso){HECHO, 0};
}
// endregion

const char *nombre(Estado *e) {
    return e == quieto     ? "quieto"
           : e == apretado ? "apretado"
           : e == trazando ? "trazando"
                           : "a_medias";
}

// region: ocurre
void ocurre(Raton *r, Suceso s) {
    Paso paso = {SUBE, r->ahora};
    while (paso.que == SUBE) {
        printf("%s %s", paso.a == r->ahora ? "" : " y a", nombre(paso.a));
        paso = paso.a(r, s);
    }
    if (paso.que == CAMBIA) r->ahora = paso.a;
}
// endregion

int main(void) {
    static const char *const nombres[] = {"pulsa", "mueve", "suelta", "escape"};
    const Suceso sucesos[] = {PULSA, MUEVE, MUEVE, ESCAPE, PULSA, SUELTA};
    Raton r = {quieto, 0};
    for (int i = 0; i < 6; ++i) {
        printf("%-7s se pregunta a", nombres[sucesos[i]]);
        ocurre(&r, sucesos[i]);
        printf(", y queda en %s con %d\n", nombre(r.ahora), r.puntos);
    }
    printf("el estado ocupa %zu bytes\n", sizeof(r.ahora));
}
