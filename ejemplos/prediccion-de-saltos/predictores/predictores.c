#include <stdint.h>
#include <stdio.h>

#define ENTRADAS 1024

uint8_t tabla[ENTRADAS]; // contadores de 0 a 3
unsigned historia;       // los últimos resultados, un bit cada uno

// region: contador
int apuesta(unsigned i) {
    return tabla[i] >= 2;
}

void aprende(unsigned i, int tomado) {
    if (tomado && tabla[i] < 3)
        tabla[i]++;
    if (!tomado && tabla[i] > 0)
        tabla[i]--;
}
// endregion

// region: indices
unsigned por_direccion(unsigned salto) {
    return salto % ENTRADAS;
}

unsigned gshare(unsigned salto) {
    return (salto ^ historia) % ENTRADAS;
}
// endregion

// Cuántas veces de mil falla en la segunda mitad de la tira, cuando ya ha aprendido.
int fallos(unsigned (*indice)(unsigned), int (*tomado)(int, unsigned *)) {
    int malas = 0;
    for (int i = 0; i < ENTRADAS; i++)
        tabla[i] = 1;
    historia = 0;
    for (int i = 0; i < 40000; i++) {
        unsigned salto;
        int resultado = tomado(i, &salto);
        unsigned entrada = indice(salto);
        malas += i >= 20000 && apuesta(entrada) != resultado;
        aprende(entrada, resultado);
        historia = historia << 1 | resultado;
    }
    return malas / 20;
}

// region: tiras
// Un bucle de cuatro vueltas: tres veces vuelve arriba y una sigue.
int bucle(int i, unsigned *salto) {
    *salto = 100;
    return i % 4 != 3;
}

int alterna(int i, unsigned *salto) {
    *salto = 100;
    return i % 2;
}

// El segundo salto pregunta lo contrario que el primero, que es al azar.
int contrarios(int i, unsigned *salto) {
    static uint32_t azar = 1;
    *salto = i % 2 ? 200 : 100;
    if (i % 2 == 0)
        azar = azar * 1103515245 + 12345;
    int moneda = azar >> 30 & 1;
    return i % 2 ? !moneda : moneda;
}
// endregion

int main(void) {
    struct {
        const char *nombre;
        int (*tomado)(int, unsigned *);
    } tiras[] = {{"bucle de 4 vueltas", bucle}, {"sí, no, sí, no", alterna}, {"dos contrarios", contrarios}};
    printf("fallos de cada 1000    contador  gshare\n");
    for (int i = 0; i < 3; i++)
        printf("%-22s %8d %7d\n", tiras[i].nombre, fallos(por_direccion, tiras[i].tomado),
               fallos(gshare, tiras[i].tomado));
}
