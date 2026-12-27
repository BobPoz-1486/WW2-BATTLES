#!/bin/bash
# Copies the finished game to the repo root (the folder above this one).
set -e; cd "$(dirname "$0")/out"
cp index.html pearl.html dday.html carentan.html stalingrad.html bastogne.html berlin.html models/*.glb sounds/*.wav ../../
echo "published 33 files"
