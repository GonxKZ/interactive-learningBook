tuvo(ana, benito).
tuvo(benito, carla).
tuvo(benito, diego).
tuvo(carla, elena).

antepasado(X, Y) :- tuvo(X, Y).
antepasado(X, Y) :- tuvo(X, Z), antepasado(Z, Y).
