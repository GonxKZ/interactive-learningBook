tuvo(ana, benito).
tuvo(benito, carla).
tuvo(benito, diego).
tuvo(carla, elena).

antepasado(X, Y) :- antepasado(X, Z), tuvo(Z, Y).
antepasado(X, Y) :- tuvo(X, Y).
