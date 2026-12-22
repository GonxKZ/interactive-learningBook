#!/usr/bin/env bash

mover() {
  local x=$1
  local v=$2
  echo $(( x + v ))
}

x = 0
v=3
for paso in 1 2 3; do
  x=$(mover "$x" "$v")
  echo "paso $paso: x = $x"
done
