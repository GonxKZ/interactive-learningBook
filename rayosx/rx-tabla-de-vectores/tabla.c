extern unsigned tope_de_la_pila;

void arrancar(void);

void quedarse_aqui(void) {
  for (;;) {
  }
}

[[gnu::weak, gnu::alias("quedarse_aqui")]] void al_fallar(void);

[[gnu::section(".vectores"), gnu::used]]
static const void *const vectores[] = {
    &tope_de_la_pila,
    (const void *)arrancar,
    nullptr,
    (const void *)al_fallar,
};
