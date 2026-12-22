// Los calcula enlazado.ld. Lo que importa de cada uno es su dirección.
extern unsigned tope_de_la_pila;
extern unsigned datos_en_flash[], datos_inicio[], datos_fin[];
extern unsigned ceros_inicio[], ceros_fin[];
extern void (*const antes_inicio[])(void), (*const antes_fin[])(void);

int main(void);

void arrancar(void) {
  const unsigned *de = datos_en_flash;
  for (unsigned *a = datos_inicio; a < datos_fin; a++) {
    *a = *de++;
  }
  for (unsigned *a = ceros_inicio; a < ceros_fin; a++) {
    *a = 0;
  }
  for (void (*const *f)(void) = antes_inicio; f < antes_fin; f++) {
    (*f)();
  }
  main();
  for (;;) {
  }
}

[[gnu::section(".vectores"), gnu::used]] static const void *const vectores[] = {
    &tope_de_la_pila,
    (const void *)arrancar,
};
