struct nodo {
    int clave;
    int hijos[2];
};

int busca(const struct nodo *nodos, int donde, int clave) {
    while (donde >= 0 && nodos[donde].clave != clave)
        donde = nodos[donde].hijos[clave > nodos[donde].clave];
    return donde;
}
