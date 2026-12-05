#!/bin/sh
set -e

# NutriSphere Health Check Script (Actuator + Nginx)
BACKEND_ACTUATOR_URL="${BACKEND_ACTUATOR_URL:-http://localhost:8080/actuator/health}"
BACKEND_API_HEALTH_URL="${BACKEND_API_HEALTH_URL:-http://localhost:8080/api/health}"
FRONTEND_URL="${FRONTEND_URL:-http://localhost}"

echo "Checking NutriSphere Services..."

# 1. Check Spring Boot Actuator Health
ACTUATOR_BODY=$(curl -fsS "$BACKEND_ACTUATOR_URL" || true)
if echo "$ACTUATOR_BODY" | grep -q '"status":"UP"'; then
  echo "✔ Backend Actuator is UP ($BACKEND_ACTUATOR_URL)"
else
  echo "✖ Backend Actuator health check failed ($ACTUATOR_BODY)"
  exit 1
fi

# 2. Check Legacy /api/health endpoint
API_STATUS=$(curl -s -o /dev/null -w "%{http_code}" "$BACKEND_API_HEALTH_URL" || echo "000")
if [ "$API_STATUS" -eq 200 ]; then
  echo "✔ Backend API Health is UP (HTTP $API_STATUS)"
else
  echo "✖ Backend /api/health failed with status: $API_STATUS"
  exit 1
fi

# 3. Check Frontend
FRONTEND_STATUS=$(curl -s -o /dev/null -w "%{http_code}" "$FRONTEND_URL" || echo "000")
if [ "$FRONTEND_STATUS" -eq 200 ] || [ "$FRONTEND_STATUS" -eq 304 ]; then
  echo "✔ Frontend is UP (HTTP $FRONTEND_STATUS)"
else
  echo "✖ Frontend health check failed with status: $FRONTEND_STATUS"
  exit 1
fi

echo "All NutriSphere services are healthy."
exit 0
