# De la función que reanuda la cuenta, el salto de entrada y el camino de una vuelta.
/actor\]:$/ { dentro = 1 }
/actor.*cold/ { dentro = 0 }
/^\.L/ { quiero = /^\.L(2|5|12):/ }
dentro && quiero && !/\.p2align/
