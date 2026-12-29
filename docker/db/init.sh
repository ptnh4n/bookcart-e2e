#!/usr/bin/env bash
set -euo pipefail

HOST="${MSSQL_HOST:-sqlserver}"
PASSWORD="${MSSQL_SA_PASSWORD:?MSSQL_SA_PASSWORD must be set}"

if [ -x /opt/mssql-tools18/bin/sqlcmd ]; then
  SQLCMD="/opt/mssql-tools18/bin/sqlcmd"
  TLS_FLAGS="-C"
else
  SQLCMD="/opt/mssql-tools/bin/sqlcmd"
  TLS_FLAGS=""
fi

echo "Waiting for SQL Server at ${HOST}..."
for attempt in $(seq 1 30); do
  if "${SQLCMD}" -S "${HOST}" -U sa -P "${PASSWORD}" ${TLS_FLAGS} -Q "SELECT 1" -b >/dev/null 2>&1; then
    echo "SQL Server is ready (attempt ${attempt}). Running init.sql..."
    "${SQLCMD}" -S "${HOST}" -U sa -P "${PASSWORD}" ${TLS_FLAGS} -i /scripts/init.sql -b
    echo "BookDB initialization complete."
    exit 0
  fi
  sleep 2
done

echo "Timed out waiting for SQL Server at ${HOST}." >&2
exit 1
