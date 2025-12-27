#!/usr/bin/env bash
set -euo pipefail

echo "Importing workflows into n8n (container: retail_n8n)..."
# Must run as 'node' user for permissions in official container
docker exec -u node retail_n8n n8n import:workflow --input=/workflows/01-daily-revenue-digest.json
docker exec -u node retail_n8n n8n import:workflow --input=/workflows/02-low-stock-ai-alert.json

echo "Done. Open n8n UI and activate the workflows."
