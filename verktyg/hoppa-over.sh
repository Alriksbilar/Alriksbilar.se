#!/bin/sh
# Netlifys "ignore"-kommando (netlify.toml). Exit 0 = hoppa över publiceringen, 1 = publicera.
# Publiceringar som startas av en build hook (tidsstyrd publicering från GitHub Actions) körs alltid,
# även om inget ändrats i koden – det är ju klockan som har ändrats.
[ -n "$INCOMING_HOOK_TITLE$INCOMING_HOOK_URL" ] && exit 1
# Annars: hoppa över när bara innehållsfilerna ändrats (de läses direkt från GitHub via /api/innehall).
git diff --quiet "$CACHED_COMMIT_REF" "$COMMIT_REF" -- . ':(exclude)nyheter.json' ':(exclude)podd.json' ':(exclude)poll.json' ':(exclude)leasing.json' ':(exclude)veckansbil.json' ':(exclude)planboken.json' ':(exclude)roligast.json' ':(exclude)README.md'
