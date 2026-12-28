struct Casco { int blindaje = 100; };
struct Motor { int combustible = 40; };
struct Nave : Casco, Motor {};
