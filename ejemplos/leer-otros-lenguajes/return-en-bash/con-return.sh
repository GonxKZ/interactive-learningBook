#!/usr/bin/env bash
mover() {
  return $(( $1 + $2 ))
}

mover 0 3
echo "de 0 a $?"
mover 250 10
echo "de 250 a $?"
