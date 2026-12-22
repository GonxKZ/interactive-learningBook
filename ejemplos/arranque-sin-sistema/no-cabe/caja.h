struct particula {
  int x; // casilla, de la 0 a la 9
  int v; // +1 o -1
};

extern struct particula caja[4];

void paso(void);
unsigned huella_de_la_caja(void);
