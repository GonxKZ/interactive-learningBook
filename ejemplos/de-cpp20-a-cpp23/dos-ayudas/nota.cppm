export module nota;
inline int redondea(double x) { return static_cast<int>(x + 0.5); }
export int nota(double puntos) { return redondea(puntos); }
