extern unsigned tope_de_la_pila;

void arrancar(void);

void quedarse_aqui(void) {
  for (;;) {
  }
}

// Mientras nadie escriba una función con estos nombres, todos son quedarse_aqui.
#define A_FALTA_DE_OTRO [[gnu::weak, gnu::alias("quedarse_aqui")]]
A_FALTA_DE_OTRO void al_nmi(void);
A_FALTA_DE_OTRO void al_fallar(void);
A_FALTA_DE_OTRO void al_memoria_prohibida(void);
A_FALTA_DE_OTRO void al_fallar_el_bus(void);
A_FALTA_DE_OTRO void al_no_entender(void);
A_FALTA_DE_OTRO void al_pedir_servicio(void);
A_FALTA_DE_OTRO void al_cambiar_de_tarea(void);
A_FALTA_DE_OTRO void al_tic(void);

[[gnu::section(".vectores"), gnu::used]] static const void *const vectores[16] = {
    [0] = &tope_de_la_pila,
    [1] = (const void *)arrancar,
    [2] = (const void *)al_nmi,
    [3] = (const void *)al_fallar,
    [4] = (const void *)al_memoria_prohibida,
    [5] = (const void *)al_fallar_el_bus,
    [6] = (const void *)al_no_entender,
    [11] = (const void *)al_pedir_servicio,
    [14] = (const void *)al_cambiar_de_tarea,
    [15] = (const void *)al_tic,
};
