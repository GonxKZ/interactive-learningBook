#include <stdio.h>
#include <stdlib.h>

// region: base
struct nodo;

struct operaciones {
    double (*valor)(const struct nodo *);
    void (*destruir)(struct nodo *);
};

struct nodo {
    const struct operaciones *tabla;
};

static double valor(const struct nodo *n) { return n->tabla->valor(n); }
static void destruir(struct nodo *n) { n->tabla->destruir(n); }

static void *pedir(size_t bytes) {
    void *p = malloc(bytes);
    if (p == nullptr) abort();
    return p;
}
// endregion

// region: numero
struct numero {
    struct nodo base;
    double n;
};

static double valor_de_numero(const struct nodo *este) {
    return ((const struct numero *)este)->n;
}

static void soltar(struct nodo *este) { free(este); }

static const struct operaciones DE_NUMERO = {valor_de_numero, soltar};

static struct nodo *numero(double n) {
    struct numero *nuevo = pedir(sizeof *nuevo);
    *nuevo = (struct numero){{&DE_NUMERO}, n};
    return &nuevo->base;
}
// endregion

// region: binario
struct binario {
    struct nodo base;
    struct nodo *a, *b;
};

static void destruir_binario(struct nodo *este) {
    struct binario *binario = (struct binario *)este;
    destruir(binario->a);
    destruir(binario->b);
    free(binario);
}

static double valor_de_suma(const struct nodo *este) {
    const struct binario *suma = (const struct binario *)este;
    return valor(suma->a) + valor(suma->b);
}

static double valor_de_producto(const struct nodo *este) {
    const struct binario *producto = (const struct binario *)este;
    return valor(producto->a) * valor(producto->b);
}

static const struct operaciones DE_SUMA = {valor_de_suma, destruir_binario};
static const struct operaciones DE_PRODUCTO = {valor_de_producto, destruir_binario};

static struct nodo *binario(const struct operaciones *tabla, struct nodo *a, struct nodo *b) {
    struct binario *nuevo = pedir(sizeof *nuevo);
    *nuevo = (struct binario){{tabla}, a, b};
    return &nuevo->base;
}
// endregion

// region: usar
int main(void) {
    struct nodo *expresion =
        binario(&DE_SUMA, numero(10), binario(&DE_PRODUCTO, numero(4), numero(0.5)));
    printf("vale %g\n", valor(expresion));
    destruir(expresion);
}
// endregion
