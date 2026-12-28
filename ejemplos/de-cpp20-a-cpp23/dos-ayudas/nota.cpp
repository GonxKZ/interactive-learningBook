// region: nota
inline int redondea(double x) { return static_cast<int>(x + 0.5); }  // al más cercano
int nota(double puntos) { return redondea(puntos); }
// endregion
