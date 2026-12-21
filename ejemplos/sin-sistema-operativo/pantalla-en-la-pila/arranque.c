extern unsigned tope_de_la_pila; // lo calcula enlazado.ld
int main(void);

void arrancar(void) {
  main();
}

[[gnu::section(".vectores"), gnu::used]] static const void *const vectores[] = {
    &tope_de_la_pila,
    (const void *)arrancar,
};
