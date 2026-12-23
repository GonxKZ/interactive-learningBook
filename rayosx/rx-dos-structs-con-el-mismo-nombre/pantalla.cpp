struct Particula { double x, y, vx, vy; bool viva; int edad; };

inline int tam() { return sizeof(Particula); }

int en_pantalla() { return tam(); }
