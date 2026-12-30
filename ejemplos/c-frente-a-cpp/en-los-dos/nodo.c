typedef struct nodo {
    nodo *siguiente;
} nodo;

int main(void) {
    nodo ultimo;
    ultimo.siguiente = 0;
    return ultimo.siguiente != 0;
}
