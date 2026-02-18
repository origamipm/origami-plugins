#!/bin/bash

# Generate a condensed structural snapshot of a codebase for AI analysis
# Outputs a single text file with directory trees and key file contents
#
# Usage: ./snapshot.sh <codebase-dir> <output-file>
# Example: ./snapshot.sh . product/features/.snapshot.txt

set -e

CODEBASE_DIR="${1:?Usage: ./snapshot.sh <codebase-dir> <output-file>}"
OUTPUT_FILE="${2:?Usage: ./snapshot.sh <codebase-dir> <output-file>}"

if [ ! -d "$CODEBASE_DIR" ]; then
  echo "Error: $CODEBASE_DIR not found or not a directory"
  exit 1
fi

mkdir -p "$(dirname "$OUTPUT_FILE")"

echo "Generating codebase snapshot from ${CODEBASE_DIR}..."

{
  echo "# Codebase Snapshot"
  echo ""
  echo "Source: ${CODEBASE_DIR}"
  echo "Generated: $(date -u +%Y-%m-%dT%H:%M:%SZ)"
  echo ""

  # 1. Top-level structure
  echo "## Top-Level Structure"
  echo '```'
  ls -1 "$CODEBASE_DIR"
  echo '```'
  echo ""

  # 2. Package.json (product identity)
  if [ -f "$CODEBASE_DIR/package.json" ]; then
    echo "## package.json"
    echo '```json'
    cat "$CODEBASE_DIR/package.json"
    echo '```'
    echo ""
  fi

  # 3. Apps directory tree (2 levels deep)
  if [ -d "$CODEBASE_DIR/apps" ]; then
    echo "## Apps Directory"
    echo '```'
    find "$CODEBASE_DIR/apps" -maxdepth 2 -type d | sed "s|$CODEBASE_DIR/||" | sort
    echo '```'
    echo ""
  fi

  # 4. App routes (the product's pages/features)
  for routes_dir in "$CODEBASE_DIR"/apps/*/app; do
    if [ -d "$routes_dir" ]; then
      APP_NAME=$(basename "$(dirname "$routes_dir")")
      echo "## App Routes: ${APP_NAME}"
      echo '```'
      find "$routes_dir" -maxdepth 4 -type f \( -name "page.tsx" -o -name "page.ts" -o -name "route.tsx" -o -name "route.ts" -o -name "layout.tsx" \) | sed "s|$CODEBASE_DIR/||" | sort
      echo '```'
      echo ""
    fi
  done

  # 5. API routes (deeper view)
  for api_dir in "$CODEBASE_DIR"/apps/*/app/api; do
    if [ -d "$api_dir" ]; then
      APP_NAME=$(basename "$(dirname "$(dirname "$api_dir")")")
      echo "## API Routes: ${APP_NAME}"
      echo '```'
      find "$api_dir" -type f -name "route.ts" | sed "s|$CODEBASE_DIR/||" | sort
      echo '```'
      echo ""
    fi
  done

  # 6. Packages directory tree
  if [ -d "$CODEBASE_DIR/packages" ]; then
    echo "## Packages"
    echo '```'
    find "$CODEBASE_DIR/packages" -maxdepth 2 -type d | sed "s|$CODEBASE_DIR/||" | sort
    echo '```'
    echo ""
  fi

  # 7. Prisma schema (data model = feature structure)
  for schema_dir in "$CODEBASE_DIR"/packages/prisma/schema "$CODEBASE_DIR"/prisma/schema "$CODEBASE_DIR"/prisma; do
    if [ -d "$schema_dir" ]; then
      echo "## Prisma Schema Files"
      for f in "$schema_dir"/*.prisma; do
        if [ -f "$f" ]; then
          echo "### $(basename "$f")"
          echo '```prisma'
          cat "$f"
          echo '```'
          echo ""
        fi
      done
      break
    fi
  done

  # 8. UI component directories (feature hints)
  for ui_dir in "$CODEBASE_DIR"/apps/*/ui "$CODEBASE_DIR"/apps/*/components "$CODEBASE_DIR"/src/components; do
    if [ -d "$ui_dir" ]; then
      APP_NAME=$(basename "$(dirname "$ui_dir")")
      echo "## UI Components: ${APP_NAME}"
      echo '```'
      find "$ui_dir" -maxdepth 2 -type d | sed "s|$CODEBASE_DIR/||" | sort
      echo '```'
      echo ""
    fi
  done

  # 9. Lib directory structure (business logic)
  for lib_dir in "$CODEBASE_DIR"/apps/*/lib "$CODEBASE_DIR"/lib "$CODEBASE_DIR"/src/lib; do
    if [ -d "$lib_dir" ]; then
      APP_NAME=$(basename "$(dirname "$lib_dir")")
      echo "## Lib: ${APP_NAME}"
      echo '```'
      find "$lib_dir" -maxdepth 2 -type d | sed "s|$CODEBASE_DIR/||" | sort
      echo '```'
      echo ""

      # Also list files in key subdirectories
      echo "### Lib files (depth 3)"
      echo '```'
      find "$lib_dir" -maxdepth 3 -type f -name "*.ts" -o -name "*.tsx" | sed "s|$CODEBASE_DIR/||" | sort
      echo '```'
      echo ""
    fi
  done

  # 10. Middleware (cross-cutting features)
  for mw in "$CODEBASE_DIR"/apps/*/middleware.ts "$CODEBASE_DIR"/middleware.ts; do
    if [ -f "$mw" ]; then
      echo "## Middleware: $(basename "$(dirname "$mw")")"
      echo '```typescript'
      cat "$mw"
      echo '```'
      echo ""
    fi
  done

  # 11. README (product description)
  if [ -f "$CODEBASE_DIR/README.md" ]; then
    echo "## README.md (first 100 lines)"
    echo '```'
    head -100 "$CODEBASE_DIR/README.md"
    echo '```'
    echo ""
  fi

} > "$OUTPUT_FILE"

LINE_COUNT=$(wc -l < "$OUTPUT_FILE" | tr -d ' ')
echo "Done. ${LINE_COUNT} lines -> ${OUTPUT_FILE}"
