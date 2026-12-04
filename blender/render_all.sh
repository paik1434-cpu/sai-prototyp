#!/bin/bash
# 크래시가 나도 이어서: 빈(자리표시) 파일을 지우고 다시 돌려요
B="/c/Program Files/Blender Foundation/Blender 5.2/blender.exe"
cd /c/Users/paik1/Documents/sai-prototyp/blender
for S in WINDOW LOBBY HOME; do
  d=out/seq_$(echo $S | tr A-Z a-z); mkdir -p $d
  want=$([ $S = WINDOW ] && echo 150 || echo 165)
  for try in 1 2 3 4 5 6; do
    find $d -size 0 -delete
    n=$(ls $d | wc -l); echo "$S try $try have $n/$want"
    [ "$n" -ge "$want" ] && break
    "$B" -b scenes_cy.blend -S $S -a > out/log_$S.txt 2>&1
  done
done
echo ALLDONE
