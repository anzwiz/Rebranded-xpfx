#!/bin/bash
set -e

# Run after every task merge:
# 1. Install / update dependencies (applies catalog changes, overrides, new packages)
# 2. Regenerate Zod schemas + React hooks if the OpenAPI spec changed
pnpm install --frozen-lockfile
pnpm --filter @workspace/api-spec run codegen
