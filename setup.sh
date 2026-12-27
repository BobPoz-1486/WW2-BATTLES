#!/bin/bash
# Run once after unzipping, and again if the folder moves: points every script at this folder.
cd "$(dirname "$0")"; OLD=$(cat .root 2>/dev/null || echo /home/claude)
grep -rlF "$OLD" --include=*.py --include=*.sh . | grep -v '^./setup.sh$' | xargs -r sed -i "s#$OLD#$PWD#g"
echo "$PWD" > .root; echo "workshop set to $PWD"
