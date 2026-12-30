#include <arpa/inet.h>
#include <stdint.h>

struct ip {
    uint8_t version;      // versión y tamaño de la cabecera
    uint8_t servicio;
    uint16_t longitud;    // de todo el paquete
    uint16_t numero;      // por si hay que partirlo
    uint16_t trozo;
    uint8_t vida;         // cuántos routers le quedan
    uint8_t protocolo;    // 6 es TCP
    uint16_t suma;
    uint32_t origen, destino;
};

struct tcp {
    uint16_t puerto_origen, puerto_destino;
    uint32_t secuencia, confirmacion;
    uint16_t banderas;    // y el tamaño de la cabecera
    uint16_t ventana;
    uint16_t suma;
    uint16_t urgente;
    uint8_t marcas[12];   // dos de relleno y las de tiempo
};

struct [[gnu::packed]] registro {
    uint8_t clase;        // 23 son datos
    uint16_t version;
    uint16_t longitud;    // de lo que viene detrás
    uint8_t pagina[1426];
    uint8_t clase_de_verdad;
    uint8_t marca[16];
};

struct paquete {
    struct ip ip;
    struct tcp tcp;
    struct registro tls;
};

static_assert(sizeof(struct paquete) == 1500);

int cuanto_viene_detras(const struct paquete *p) {
    return ntohs(p->tls.longitud);
}
