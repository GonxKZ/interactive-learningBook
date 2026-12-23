#include <stdint.h>

enum clase : uint16_t { CAMBIO = 1, COMPENSA, CONFIRMA, FIN };

struct apunte {
    uint32_t suma;       // con ella se sabe si está entero
    enum clase clase;
    uint16_t transaccion;
    uint64_t anterior;   // el LSN del apunte anterior de la misma
    uint32_t pagina;
    uint32_t hueco;      // qué saldo de esa página
    int64_t viejo;       // para deshacer
    int64_t nuevo;       // para rehacer
    uint64_t sigue;      // en los de compensación, por dónde seguir
};

static_assert(sizeof(struct apunte) == 48);

struct pagina {
    uint64_t lsn;        // el del último cambio que lleva dentro
    int64_t saldos[2];
};

void rehaz(struct pagina *p, const struct apunte *a, uint64_t lsn) {
    if (p->lsn < lsn) {
        p->saldos[a->hueco] += a->nuevo - a->viejo;
        p->lsn = lsn;
    }
}
