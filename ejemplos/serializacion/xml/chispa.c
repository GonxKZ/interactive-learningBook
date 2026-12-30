#include <stdio.h>
#include <string.h>
#include "xml.h"

static void pinta(const char *s, size_t cuantos)
{
    for (size_t i = 0; i < cuantos; ++i) {
        if (i % 40 == 0) printf("%s%4zu  ", i ? "\n" : "", i);
        putchar(s[i] ? s[i] : '_');
    }
    printf("\n");
}

static void arbol(const struct nodo *n, const char *base, int nivel)
{
    printf("%*s%s, en el %td", 4 * nivel, "", n->nombre, n->nombre - base);
    if (n->primer_hijo == nullptr)
        printf(", y su texto en el %td: %s", n->texto - base, n->texto);
    printf("\n");
    for (const struct nodo *h = n->primer_hijo; h; h = h->siguiente)
        arbol(h, base, nivel + 1);
}

int main(void)
{
    char s[] = "<chispa><id>7</id><nota>x &lt; 3 &amp;&amp; y &gt; 2</nota>"
               "<edad>300</edad></chispa>";
    const size_t largo = sizeof s - 1;
    printf("antes\n");
    pinta(s, largo);
    const struct nodo *raiz = analiza(s);
    printf("\ndespués, con _ donde hay un cero\n");
    pinta(s, largo);
    printf("\n");
    arbol(raiz, s, 0);
    printf("\nel último hijo es %s. %zu nodos de %zu bytes, y %zu petición\n",
           ultimo_hijo(raiz)->nombre, nodos, sizeof *raiz, paginas);
}
